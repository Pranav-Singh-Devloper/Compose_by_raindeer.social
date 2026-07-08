'use client';

import React, { useState, useEffect, useRef } from 'react';
import templatesData from '@/lib/frameworks/templates.json';
import { buildMessages, Template, StyleProfile, ChatMessage, selectTemplate, parseGeneratedPost } from '@/lib/frameworks/engine';
import { getActiveKey, getActiveKeyId } from '@/lib/vault/vault';
import ModelPicker from './ModelPicker';
import TavilyResearch from './TavilyResearch';
import LimitMeter from './LimitMeter';
import { updateRateLimitSnapshot } from '@/lib/limits/limits';
import { classifyAndEscalate429 } from '@/lib/limits/escalation';
import { hasConcreteSpecifics, getSpecificityQuestion, runAntiAISelfCheck, buildAntiAIRewritePrompt } from '@/lib/frameworks/antiAI';
import { buildReshareMessages, verifyAdvocacySpecificity, calculateJaccardSimilarity, AdvocateInput, extractAllowedNumbersAndScale, checkFabricatedNumbersAndScale } from '@/lib/frameworks/advocacy';

interface AIStudioProps {
  onInsert: (text: string, frameworkId: string, blueprint?: { geography: string; format: string; niche: string }) => void;
  currentEditorText: string;
  initialBlueprint?: { geography: string; format: string; niche: string } | null;
}

export default function AIStudio({ onInsert, currentEditorText: _currentEditorText, initialBlueprint }: AIStudioProps) {
  // Strategy Blueprint (9 variables)
  const [persona, setPersona] = useState('Founder');
  const [niche, setNiche] = useState(initialBlueprint?.niche || 'Tech');
  const [audience, setAudience] = useState('Buyers');
  const [geography, setGeography] = useState(initialBlueprint?.geography || 'US');
  const [language, setLanguage] = useState('English');
  const [primaryMetric, setPrimaryMetric] = useState<'reach' | 'followers' | 'DMs' | 'comments'>('reach');
  const [inputMode, setInputMode] = useState<'topic' | 'story' | 'ideate'>('topic');
  const [voice, setVoice] = useState<'contrarian' | 'warm' | 'data' | 'punchy'>('punchy');
  const initialFormat = initialBlueprint?.format;
  const resolvedFormat: 'text' | 'carousel' | 'video' | 'surprise-me' = (initialFormat === 'text' || initialFormat === 'carousel' || initialFormat === 'video' || initialFormat === 'surprise-me') ? initialFormat : 'text';
  const [format, setFormat] = useState<'text' | 'carousel' | 'video' | 'surprise-me'>(resolvedFormat);

  const [slotValues, setSlotValues] = useState<Record<string, string>>({});
  const [selectedModel, setSelectedModel] = useState<string>('');
  
  const [isGenerating, setIsGenerating] = useState(false);
  const [generatedText, setGeneratedText] = useState('');
  const [error, setError] = useState('');

  // Specificity Soft-Nudge State
  const [specificityQuestion, setSpecificityQuestion] = useState<string | null>(null);
  const [specificityAnswer, setSpecificityAnswer] = useState('');
  const [bypassSpecificity, setBypassSpecificity] = useState(false);

  // Hook Picker State
  const [selectedHookIndex, setSelectedHookIndex] = useState<number>(0);

  // Anti-AI self-check metrics
  const [antiAIPasses, setAntiAIPasses] = useState(true);
  const [antiAIIssues, setAntiAIIssues] = useState<string[]>([]);
  const [isPolishing, setIsPolishing] = useState(false);

  // Ephemeral research context and style profile flags
  const [includeResearch, setIncludeResearch] = useState(false);
  const [researchSnippet, setResearchSnippet] = useState('');
  const [includeStyleProfile, setIncludeStyleProfile] = useState(false);
  const [styleProfileData, setStyleProfileData] = useState<StyleProfile | null>(null);

  // Advocacy States
  const [studioTab, setStudioTab] = useState<'draft' | 'advocacy'>('draft');
  const [advocates, setAdvocates] = useState<AdvocateInput[]>([
    { name: 'Sarah', persona: 'Founder/CEO', voice: 'contrarian', storyPrompt: '' },
    { name: 'Dave', persona: 'Developer/Engineer', voice: 'punchy', storyPrompt: '' },
    { name: 'Elena', persona: 'Sales/Customer Support', voice: 'warm', storyPrompt: '' }
  ]);
  const [generatingAdvocateIndex, setGeneratingAdvocateIndex] = useState<number | null>(null);
  const [advocacyReshares, setAdvocacyReshares] = useState<Record<number, { hooks: { family: string; text: string }[]; body: string; cta: string; hashtags: string[]; selectedHookIndex: number; isValid: boolean; error?: string }>>({});
  const [overlapScores, setOverlapScores] = useState<Record<number, number>>({});
  const [advocacyError, setAdvocacyError] = useState<string>('');
  const [isGeneratingAdvocacy, setIsGeneratingAdvocacy] = useState<boolean>(false);
  const [advocacyStatus, setAdvocacyStatus] = useState<string>('');

  // References for aborting streams
  const abortControllerRef = useRef<AbortController | null>(null);

  // Auto-selected template based on current variables
  const computedTemplate = selectTemplate({
    persona, niche, audience, geography, language, primaryMetric, inputMode, voice, format
  }, templatesData as Template[]);

  // Load Style Profile from API on mount
  useEffect(() => {
    async function fetchStyleProfile() {
      try {
        const res = await fetch('/api/style-profile');
        if (res.ok) {
          const data = await res.json();
          if (data && data.derived) {
            setStyleProfileData(data);
            setIncludeStyleProfile(true);
          }
        }
      } catch {
        // Fail silently
      }
    }
    fetchStyleProfile();
  }, []);

  const [isHookTipDismissed, setIsHookTipDismissed] = useState<boolean>(() => {
    if (typeof window !== 'undefined') {
      return localStorage.getItem('warning-dismissed-hook-tip') === 'true';
    }
    return true;
  });

  // Update parsed package and default hook whenever generated text finishes/changes
  const parsedPackage = React.useMemo(() => {
    return generatedText ? parseGeneratedPost(generatedText) : null;
  }, [generatedText]);

  // Handle slot value inputs
  const handleSlotChange = (slot: string, value: string) => {
    setSlotValues((prev) => ({ ...prev, [slot]: value }));
  };

  const handleCancelGeneration = () => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      setIsGenerating(false);
      setIsPolishing(false);
      setIsGeneratingAdvocacy(false);
      setGeneratingAdvocateIndex(null);
    }
  };

  const streamFromGroq = async (messages: ChatMessage[], onChunk?: (text: string) => void): Promise<string> => {
    const keyId = await getActiveKeyId('groq');
    const apiKey = await getActiveKey('groq');
    if (!keyId || !apiKey) {
      throw new Error('Please configure and select an active Groq API key in Settings.');
    }

    if (!selectedModel) {
      throw new Error('Please select a Groq model.');
    }

    abortControllerRef.current = new AbortController();
    const res = await fetch('/api/proxy/groq', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: selectedModel,
        messages,
        stream: true,
        max_tokens: 2048,
      }),
      signal: abortControllerRef.current.signal,
    });

    await updateRateLimitSnapshot(keyId, selectedModel, res.headers);

    if (res.status === 429) {
      const errorBody = await res.json().catch(() => ({}));
      await classifyAndEscalate429(errorBody, res.headers, selectedModel, keyId);
      throw new Error('Rate limit reached (429). See escalation suggestions.');
    }

    if (!res.ok) {
      const errDetails = await res.json().catch(() => ({}));
      throw new Error(errDetails.error?.message || `API Error: ${res.statusText} (${res.status})`);
    }

    const reader = res.body?.getReader();
    if (!reader) {
      throw new Error('Readable stream not supported.');
    }

    const decoder = new TextDecoder('utf-8');
    let buffer = '';
    let accumulatedText = '';

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;

      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split('\n');
      buffer = lines.pop() || '';

      for (const line of lines) {
        const cleanLine = line.trim();
        if (!cleanLine) continue;

        if (cleanLine.startsWith('data: ')) {
          const dataStr = cleanLine.slice(6);
          if (dataStr === '[DONE]') break;
          try {
            const json = JSON.parse(dataStr);
            const textChunk = json.choices?.[0]?.delta?.content || '';
            accumulatedText += textChunk;
            if (onChunk) {
              onChunk(accumulatedText);
            } else {
              setGeneratedText(accumulatedText);
            }
          } catch {
            // Ignore partial parse failures
          }
        }
      }
    }

    return accumulatedText;
  };

  const handleGenerate = async () => {
    setError('');
    setIsGenerating(true);
    setIsPolishing(false);
    setGeneratedText('');
    setAntiAIPasses(true);
    setAntiAIIssues([]);

    // 1. Specificity check soft nudge
    const allInputText = Object.values(slotValues).join(' ');
    if (!hasConcreteSpecifics(allInputText) && !bypassSpecificity) {
      const question = getSpecificityQuestion(allInputText, niche);
      setSpecificityQuestion(question);
      setIsGenerating(false);
      return;
    }

    try {
      const variables = { persona, niche, audience, geography, language, primaryMetric, inputMode, voice, format };
      const messages = buildMessages(
        computedTemplate,
        slotValues,
        includeStyleProfile ? styleProfileData : null,
        includeResearch ? researchSnippet : null,
        variables
      );

      let attempts = 0;
      const maxAttempts = 3;
      let finalOutput = '';

      while (attempts < maxAttempts) {
        attempts++;
        setIsPolishing(false);
        setGeneratedText('');

        const firstPassResult = await streamFromGroq(messages);
        const checkResult = runAntiAISelfCheck(firstPassResult);
        setAntiAIPasses(checkResult.passes);
        setAntiAIIssues(checkResult.issues);

        let currentDraft = firstPassResult;
        if (!checkResult.passes) {
          setIsPolishing(true);
          const rewriteMessages = buildAntiAIRewritePrompt(firstPassResult, checkResult.issues);
          setGeneratedText('');
          const polishedResult = await streamFromGroq(rewriteMessages);
          const finalCheck = runAntiAISelfCheck(polishedResult);
          currentDraft = finalCheck.cleanedText;
          setAntiAIPasses(true);
          setAntiAIIssues([]);
        }

        const parsed = parseGeneratedPost(currentDraft);
        finalOutput = currentDraft;

        if (parsed.isValid) {
          break;
        } else if (attempts < maxAttempts) {
          console.warn(`[AIStudio] Attempt ${attempts} generated invalid structure/JSON. Retrying...`);
        }
      }

      setGeneratedText(finalOutput);
    } catch (err: unknown) {
      if (err instanceof Error && err.name === 'AbortError') return;
      setError(err instanceof Error ? err.message : 'Failed to generate post');
    } finally {
      setIsGenerating(false);
      setIsPolishing(false);
      setBypassSpecificity(false);
    }
  };

  const generateAdvocateReshare = async (
    advocate: AdvocateInput,
    onChunk: (text: string) => void
  ) => {
    const messages = buildReshareMessages(_currentEditorText, advocate);
    let attempts = 0;
    const maxAttempts = 3;
    let currentDraft = '';

    while (attempts < maxAttempts) {
      attempts++;
      const rawResult = await streamFromGroq(messages, onChunk);
      const checkResult = runAntiAISelfCheck(rawResult);
      
      currentDraft = rawResult;
      if (!checkResult.passes) {
        const rewriteMessages = buildAntiAIRewritePrompt(rawResult, checkResult.issues);
        const polishedResult = await streamFromGroq(rewriteMessages, onChunk);
        const finalCheck = runAntiAISelfCheck(polishedResult);
        currentDraft = finalCheck.cleanedText;
      }
      
      const parsed = parseGeneratedPost(currentDraft);
      const allowedNumbers = extractAllowedNumbersAndScale(_currentEditorText, advocate.storyPrompt);
      const checkedText = parsed.hooks.map(h => h.text).join(' ') + ' ' + parsed.body + ' ' + parsed.cta;
      const fabricationCheck = checkFabricatedNumbersAndScale(checkedText, allowedNumbers);

      if (parsed.isValid && fabricationCheck.passes) {
        return {
          hooks: parsed.hooks,
          body: parsed.body,
          cta: parsed.cta,
          hashtags: parsed.hashtags,
          selectedHookIndex: 0,
          isValid: true
        };
      } else if (attempts < maxAttempts) {
        console.warn(`[AIStudio] Advocate reshare attempt ${attempts} invalid structure or fabrication detected (terms: ${fabricationCheck.fabricatedTerms.join(', ')}). Retrying...`);
      }
    }

    const parsed = parseGeneratedPost(currentDraft);
    return {
      hooks: parsed.hooks,
      body: parsed.body,
      cta: parsed.cta,
      hashtags: parsed.hashtags,
      selectedHookIndex: 0,
      isValid: false
    };
  };

  const handleGenerateAdvocacy = async () => {
    if (!_currentEditorText.trim()) {
      setAdvocacyError('Please write or generate a draft in the main editor first.');
      return;
    }
    setAdvocacyError('');
    setAdvocacyStatus('');
    setIsGeneratingAdvocacy(true);
    setGeneratingAdvocateIndex(0);
    setAdvocacyReshares({});
    setOverlapScores({});

    try {
      for (let i = 0; i < advocates.length; i++) {
        setGeneratingAdvocateIndex(i);
        const advocate = advocates[i];
        
        const result = await generateAdvocateReshare(advocate, (text) => {
          setAdvocacyReshares(prev => ({
            ...prev,
            [i]: {
              hooks: [],
              body: text,
              cta: '',
              hashtags: [],
              selectedHookIndex: 0,
              isValid: false
            }
          }));
        });

        const overlap = calculateJaccardSimilarity(_currentEditorText, result.body);
        setOverlapScores(prev => ({ ...prev, [i]: overlap }));
        
        setAdvocacyReshares(prev => ({
          ...prev,
          [i]: result
        }));
      }
    } catch (err: unknown) {
      console.error('Error generating advocacy package:', err);
      setAdvocacyError(err instanceof Error ? err.message : 'Rate limit or network error occurred during advocacy generation.');
    } finally {
      setIsGeneratingAdvocacy(false);
      setGeneratingAdvocateIndex(null);
    }
  };

  const handleSaveAdvocateDraft = async (advocateText: string) => {
    setAdvocacyStatus('Saving draft...');
    try {
      const res = await fetch('/api/posts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          bodyRaw: advocateText,
          bodyFormatted: advocateText,
          status: 'draft',
        }),
      });
      if (res.ok) {
        setAdvocacyStatus('Reshare variant saved successfully as a new draft!');
      } else {
        setAdvocacyError('Failed to save draft post.');
      }
    } catch (err) {
      console.error(err);
      setAdvocacyError('Failed to save draft post.');
    }
  };

  const handleAddAdvocate = () => {
    setAdvocates(prev => [
      ...prev,
      { name: `Advocate ${prev.length + 1}`, persona: 'Developer/Engineer', voice: 'punchy', storyPrompt: '' }
    ]);
  };

  const handleRemoveAdvocate = (index: number) => {
    setAdvocates(prev => prev.filter((_, idx) => idx !== index));
  };

  const handleUpdateAdvocate = (index: number, key: keyof AdvocateInput, value: string) => {
    setAdvocates(prev => prev.map((adv, idx) => idx === index ? { ...adv, [key]: value } : adv));
  };

  const handleInsert = () => {
    if (!parsedPackage) return;
    const chosenHook = parsedPackage.hooks[selectedHookIndex]?.text || '';
    const fullText = `${chosenHook}\n\n${parsedPackage.body}\n\n${parsedPackage.cta}\n\n${parsedPackage.hashtags.join(' ')}`;
    onInsert(fullText, computedTemplate.id, { geography, format, niche });
  };

  const handleBypassSpecificity = () => {
    setSpecificityQuestion(null);
    setBypassSpecificity(true);
    // Timeout to let state update resolve before calling generate
    setTimeout(() => {
      handleGenerate();
    }, 50);
  };

  const handleAnswerSpecificity = () => {
    if (!specificityAnswer.trim()) return;
    // Append specificity answer to first slot dynamically
    const firstSlot = computedTemplate.slots[0];
    if (firstSlot) {
      setSlotValues(prev => ({
        ...prev,
        [firstSlot]: `${prev[firstSlot] || ''}\nSpecific details: ${specificityAnswer}`
      }));
    }
    setSpecificityQuestion(null);
    setSpecificityAnswer('');
    setBypassSpecificity(true);
    setTimeout(() => {
      handleGenerate();
    }, 50);
  };

  return (
    <div className="flex flex-col gap-6 bg-[#0D1524] border border-[rgba(148,171,255,0.10)] rounded-xl p-5 text-sm h-full overflow-y-auto">
      <div className="flex justify-between items-center border-b border-[rgba(148,171,255,0.10)] pb-3">
        <h2 className="text-base font-bold font-display text-white">AI Generation Studio</h2>
      </div>

      {/* Model Picker & rate meter */}
      <ModelPicker selectedModel={selectedModel} setSelectedModel={setSelectedModel} />
      <LimitMeter />

      {/* Tab Switcher */}
      <div className="flex border-b border-[rgba(148,171,255,0.10)] text-xs">
        <button
          type="button"
          onClick={() => setStudioTab('draft')}
          className={`flex-1 py-2 font-semibold border-b-2 transition-all ${
            studioTab === 'draft'
              ? 'border-[#38BDF8] text-white'
              : 'border-transparent text-[#93A5C4] hover:text-white'
          }`}
        >
          Main Draft
        </button>
        <button
          type="button"
          onClick={() => setStudioTab('advocacy')}
          className={`flex-1 py-2 font-semibold border-b-2 transition-all ${
            studioTab === 'advocacy'
              ? 'border-[#38BDF8] text-white'
              : 'border-transparent text-[#93A5C4] hover:text-white'
          }`}
        >
          Advocacy Package
        </button>
      </div>

      {studioTab === 'draft' && (
        <>
          {/* Tavily Research Panel */}
          <TavilyResearch
            onResearchGenerated={setResearchSnippet}
            includeResearch={includeResearch}
            setIncludeResearch={setIncludeResearch}
          />

      {/* Specificity Soft Nudge Modal/Alert */}
      {specificityQuestion && (
        <div className="p-4 rounded-xl border border-yellow-600/30 bg-yellow-950/20 text-yellow-200 space-y-3">
          <div className="text-xs font-semibold uppercase tracking-wider text-yellow-500">
            Engineered Odds Specificity Nudge
          </div>
          <p className="text-xs leading-relaxed">
            Your input is a bit general. To help this post break out and bypass LinkedIn&apos;s quality checks, we suggest adding a specific detail:
          </p>
          <div className="text-xs italic font-mono bg-[#161F30] p-2.5 rounded border border-[#22314D] text-white">
            {specificityQuestion}
          </div>
          <input
            type="text"
            value={specificityAnswer}
            onChange={(e) => setSpecificityAnswer(e.target.value)}
            placeholder="e.g. 42% cost reduction, Notion automation..."
            className="w-full bg-[#161F30] border border-[#22314D] rounded-lg p-2 text-xs text-white focus:border-[#38BDF8] outline-none"
          />
          <div className="flex gap-2 text-xs pt-1">
            <button
              onClick={handleAnswerSpecificity}
              className="px-3 py-1.5 bg-yellow-600 hover:bg-yellow-500 text-white rounded font-semibold transition"
            >
              Add Detail & Generate
            </button>
            <button
              onClick={handleBypassSpecificity}
              className="px-3 py-1.5 bg-[#1C2638] hover:bg-[#2A374E] text-[#93A5C4] rounded font-semibold transition"
            >
              Proceed Anyway
            </button>
          </div>
        </div>
      )}

      {/* Strategy Blueprint (13 Variable Dashboard Panel) */}
      <div className="border border-[#22314D] rounded-xl p-4 bg-[#111A2E] space-y-4">
        <div className="text-xs font-bold font-display uppercase tracking-wider text-[#38BDF8]">
          Strategy Blueprint Variables
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div className="flex flex-col gap-1">
            <label className="text-[10px] text-[#93A5C4] uppercase">Persona</label>
            <select
              value={persona}
              onChange={(e) => setPersona(e.target.value)}
              className="bg-[#161F30] border border-[#22314D] text-xs text-white p-2 rounded outline-none cursor-pointer"
            >
              <option>Founder</option>
              <option>Seller</option>
              <option>Job-seeker</option>
              <option>Creator</option>
              <option>Agency</option>
            </select>
          </div>

          <div className="flex flex-col gap-1">
            <label className="text-[10px] text-[#93A5C4] uppercase">Niche</label>
            <select
              value={niche}
              onChange={(e) => setNiche(e.target.value)}
              className="bg-[#161F30] border border-[#22314D] text-xs text-white p-2 rounded outline-none cursor-pointer"
            >
              <option>Tech</option>
              <option>B2B SaaS</option>
              <option>Finance</option>
              <option>Marketing</option>
              <option>Consulting</option>
            </select>
          </div>

          <div className="flex flex-col gap-1">
            <label className="text-[10px] text-[#93A5C4] uppercase">Audience</label>
            <select
              value={audience}
              onChange={(e) => setAudience(e.target.value)}
              className="bg-[#161F30] border border-[#22314D] text-xs text-white p-2 rounded outline-none cursor-pointer"
            >
              <option>Peers</option>
              <option>Buyers</option>
              <option>Recruiters</option>
            </select>
          </div>

          <div className="flex flex-col gap-1">
            <label className="text-[10px] text-[#93A5C4] uppercase">Geography</label>
            <select
              value={geography}
              onChange={(e) => setGeography(e.target.value)}
              className="bg-[#161F30] border border-[#22314D] text-xs text-white p-2 rounded outline-none cursor-pointer"
            >
              <option>US</option>
              <option>UK</option>
              <option>India</option>
              <option>EU</option>
              <option>APAC</option>
              <option>LATAM</option>
              <option>Australia</option>
              <option>Middle East</option>
              <option>Global</option>
            </select>
          </div>

          <div className="flex flex-col gap-1">
            <label className="text-[10px] text-[#93A5C4] uppercase">Language</label>
            <select
              value={language}
              onChange={(e) => setLanguage(e.target.value)}
              className="bg-[#161F30] border border-[#22314D] text-xs text-white p-2 rounded outline-none cursor-pointer"
            >
              <option>English</option>
              <option>French</option>
              <option>Spanish</option>
            </select>
          </div>

          <div className="flex flex-col gap-1">
            <label className="text-[10px] text-[#93A5C4] uppercase">Primary Metric</label>
            <select
              value={primaryMetric}
              onChange={(e) => setPrimaryMetric(e.target.value as 'reach' | 'followers' | 'DMs' | 'comments')}
              className="bg-[#161F30] border border-[#22314D] text-xs text-white p-2 rounded outline-none cursor-pointer"
            >
              <option value="reach">Reach (Saves/Sends)</option>
              <option value="comments">Comments</option>
              <option value="DMs">DMs (Leads)</option>
              <option value="followers">Follower Growth</option>
            </select>
          </div>

          <div className="flex flex-col gap-1">
            <label className="text-[10px] text-[#93A5C4] uppercase">Input Mode</label>
            <select
              value={inputMode}
              onChange={(e) => setInputMode(e.target.value as 'topic' | 'story' | 'ideate')}
              className="bg-[#161F30] border border-[#22314D] text-xs text-white p-2 rounded outline-none cursor-pointer"
            >
              <option value="topic">Topic (Breakdown/Idea)</option>
              <option value="story">Story (Personal Moment)</option>
            </select>
          </div>

          <div className="flex flex-col gap-1">
            <label className="text-[10px] text-[#93A5C4] uppercase">Voice</label>
            <select
              value={voice}
              onChange={(e) => setVoice(e.target.value as 'contrarian' | 'warm' | 'data' | 'punchy')}
              className="bg-[#161F30] border border-[#22314D] text-xs text-white p-2 rounded outline-none cursor-pointer"
            >
              <option value="contrarian">Contrarian</option>
              <option value="warm">Warm</option>
              <option value="data">Data</option>
              <option value="punchy">Punchy</option>
            </select>
          </div>
        </div>

        <div className="flex flex-col gap-1">
          <label className="text-[10px] text-[#93A5C4] uppercase">Output Format</label>
          <select
            value={format}
            onChange={(e) => setFormat(e.target.value as 'text' | 'carousel' | 'video' | 'surprise-me')}
            className="bg-[#161F30] border border-[#22314D] text-xs text-white p-2 rounded outline-none cursor-pointer w-full"
          >
            <option value="text">Plain Text</option>
            <option value="carousel">Document Carousel (PDF)</option>
            <option value="video">Short Video (&lt;90s)</option>
            <option value="surprise-me">Surprise Me</option>
          </select>
        </div>

        <div className="text-[11px] text-[#38BDF8] pt-1">
          Auto-selected Architecture: <span className="font-semibold font-mono">{computedTemplate.name}</span>
        </div>

        {!isHookTipDismissed && (
          <div className="bg-[#FBBF24]/10 border border-[#FBBF24]/30 rounded-lg p-2.5 flex justify-between items-start text-[11px] text-[#FBBF24] mt-2">
            <div className="flex-1 leading-relaxed">
              <span>The first two lines determine 80% of reach. </span>
              <a
                href="/blog/how-linkedin-works-2026#the-hook-is-80-percent-of-the-job"
                target="_blank"
                rel="noopener noreferrer"
                className="underline hover:text-white font-semibold"
              >
                Why this works &rarr;
              </a>
            </div>
            <button
              type="button"
              onClick={() => {
                setIsHookTipDismissed(true);
                localStorage.setItem('warning-dismissed-hook-tip', 'true');
              }}
              className="text-[#FBBF24] hover:text-white ml-2 font-mono font-bold text-sm leading-none focus:outline-none cursor-pointer"
            >
              &times;
            </button>
          </div>
        )}
      </div>

      {/* Dynamically Render Slots for computed Template */}
      <div className="space-y-4">
        <label className="text-xs font-semibold text-[#9CA3AF]">Content Inputs</label>
        <div className="space-y-3">
          {computedTemplate.slots.map((slot) => {
            const label = slot
              .split('_')
              .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
              .join(' ');
            return (
              <div key={slot} className="space-y-1">
                <label className="text-[10px] uppercase tracking-wider text-[#9CA3AF]">
                  {label}
                </label>
                <textarea
                  rows={2}
                  value={slotValues[slot] || ''}
                  onChange={(e) => handleSlotChange(slot, e.target.value)}
                  placeholder={`Provide details for ${label.toLowerCase()}...`}
                  className="w-full bg-[#161F30] border border-[#22314D] rounded-lg p-2 text-xs text-[#F3F4F6] focus:border-[#38BDF8] outline-none resize-none"
                />
              </div>
            );
          })}
        </div>

        {/* Style Profile Option */}
        {styleProfileData && (
          <label className="flex items-center gap-2 text-xs text-[#9CA3AF] cursor-pointer">
            <input
              type="checkbox"
              checked={includeStyleProfile}
              onChange={(e) => setIncludeStyleProfile(e.target.checked)}
              className="rounded border-[#22314D] bg-[#161F30] text-[#38BDF8] outline-none"
            />
            Inject Style Profile ({styleProfileData.derived.avgSentenceLength.toFixed(0)}w avg)
          </label>
        )}

        {/* Generate / Action Button */}
        <div className="flex gap-2">
          {!isGenerating ? (
            <button
              onClick={handleGenerate}
              disabled={computedTemplate.slots.some((s) => !slotValues[s]?.trim())}
              className="flex-1 py-2 text-xs font-semibold bg-gradient-to-r from-[#0077B5] to-[#38BDF8] text-white rounded-lg hover:opacity-90 disabled:opacity-40 transition-opacity"
            >
              Generate Draft
            </button>
          ) : (
            <button
              onClick={handleCancelGeneration}
              className="flex-1 py-2 text-xs font-semibold bg-red-950/40 border border-red-900 text-red-400 rounded-lg hover:bg-red-950/60 transition-colors animate-pulse"
            >
              {isPolishing ? 'Cancel Polishing...' : 'Stop Generating'}
            </button>
          )}
        </div>
      </div>

      {/* Generated Result Pane */}
      {(generatedText || isGenerating || error) && (
        <div className="border-t border-[rgba(148,171,255,0.10)] pt-4 mt-auto space-y-4">
          <div className="flex justify-between items-center text-xs">
            <span className="font-semibold text-white">Result Pane</span>
            {isPolishing && (
              <span className="text-[10px] text-yellow-400 font-mono animate-pulse">
                Polishing draft (anti-AI pass)...
              </span>
            )}
          </div>

          {error && (
            <div className="p-3 bg-red-950/20 border border-red-900/50 text-red-400 rounded-lg text-xs">
              {error}
            </div>
          )}

          {!antiAIPasses && antiAIIssues.length > 0 && (
            <div className="p-3 bg-yellow-950/20 border border-yellow-900/50 text-yellow-400 rounded-lg text-xs space-y-1">
              <div className="font-semibold">Polishing draft to resolve AI-like patterns:</div>
              <ul className="list-disc pl-4 space-y-0.5">
                {antiAIIssues.map((issue, idx) => (
                  <li key={idx}>{issue}</li>
                ))}
              </ul>
            </div>
          )}

          {/* Prompt-driven Hook Picker UI (Equal weight visual moment) */}
          {parsedPackage && parsedPackage.hooks.length > 0 && (
            <div className="space-y-2">
              <label className="text-[10px] uppercase tracking-wider text-[#93A5C4]">Surfaced Hooks (Select One)</label>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
                {parsedPackage.hooks.map((h, i) => (
                  <button
                    key={i}
                    onClick={() => setSelectedHookIndex(i)}
                    className={`p-3 rounded-lg border text-left text-xs transition-all ${
                      selectedHookIndex === i
                        ? 'bg-[#1E3A8A] border-[#38BDF8] text-white font-medium shadow-lg'
                        : 'bg-[#161F30] border-[#22314D] text-[#93A5C4] hover:border-[#38BDF8]/50 hover:bg-[#1E293B]'
                    }`}
                  >
                    <div className="text-[9px] uppercase tracking-wider font-bold mb-1 opacity-70">
                      {h.family} Hook
                    </div>
                    <div className="line-clamp-2 leading-relaxed">
                      {h.text}
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}

          {parsedPackage && !parsedPackage.isValid && (
            <div className="p-3 bg-red-950/20 border border-red-900/50 text-red-400 rounded-lg text-xs">
              Format Parsing Warning: The AI response did not match the expected structure. Please click Regenerate to try again.
            </div>
          )}

          {generatedText && parsedPackage && (
            <div className="bg-[#0B0F19] border border-[#22314D] rounded-lg p-3 text-xs font-sans text-[#F3F4F6] whitespace-pre-wrap max-h-[250px] overflow-y-auto leading-relaxed">
              {/* Preview with the chosen hook swap */}
              <span className="text-[#38BDF8] font-semibold">
                {parsedPackage.hooks[selectedHookIndex]?.text || ''}
              </span>
              {`\n\n${parsedPackage.body}\n\n${parsedPackage.cta}\n\n${parsedPackage.hashtags.join(' ')}`}
            </div>
          )}

          {generatedText && !isGenerating && (
            <div className="grid grid-cols-2 gap-2">
              <button
                onClick={handleInsert}
                disabled={parsedPackage ? !parsedPackage.isValid : false}
                className="py-1.5 text-xs font-semibold bg-[#22314D] hover:bg-[#38BDF8] text-white rounded transition-colors disabled:opacity-40 disabled:hover:bg-[#22314D]"
              >
                Insert to Editor
              </button>
              <button
                onClick={handleGenerate}
                className="py-1.5 text-xs font-semibold bg-[#131D31] hover:bg-[#22314D] text-[#38BDF8] rounded border border-[#22314D] transition-colors"
              >
                Regenerate
              </button>
            </div>
          )}
        </div>
      )}
      </>
      )}

      {studioTab === 'advocacy' && (
        <div className="space-y-6">
          {/* Advocates Roster Panel */}
          <div className="border border-[#22314D] rounded-xl p-4 bg-[#111A2E] space-y-4">
            <div className="flex justify-between items-center">
              <div className="text-xs font-bold font-display uppercase tracking-wider text-[#38BDF8]">
                Employee Advocates Roster
              </div>
              <button
                type="button"
                onClick={handleAddAdvocate}
                disabled={isGeneratingAdvocacy}
                className="px-2.5 py-1 text-[10px] font-semibold bg-[#22314D] hover:bg-[#38BDF8] text-white rounded transition"
              >
                + Add Advocate
              </button>
            </div>

            <div className="space-y-4 max-h-[300px] overflow-y-auto pr-1">
              {advocates.map((adv, idx) => (
                <div key={idx} className="border border-[#22314D]/50 bg-[#0F172A] p-3 rounded-lg space-y-2 relative">
                  <button
                    type="button"
                    onClick={() => handleRemoveAdvocate(idx)}
                    disabled={isGeneratingAdvocacy || advocates.length <= 1}
                    className="absolute top-2 right-2 text-[#F87171] hover:text-red-400 disabled:opacity-30 text-xs font-semibold"
                    title="Remove Advocate"
                  >
                    Remove
                  </button>

                  <div className="grid grid-cols-2 gap-2">
                    <div className="flex flex-col gap-1">
                      <label className="text-[9px] text-[#93A5C4] uppercase">Name</label>
                      <input
                        type="text"
                        value={adv.name}
                        disabled={isGeneratingAdvocacy}
                        onChange={(e) => handleUpdateAdvocate(idx, 'name', e.target.value)}
                        placeholder="Sarah"
                        className="bg-[#161F30] border border-[#22314D] text-xs text-white p-1.5 rounded outline-none focus:border-[#38BDF8]"
                      />
                    </div>
                    <div className="flex flex-col gap-1">
                      <label className="text-[9px] text-[#93A5C4] uppercase">Role/Persona Focus</label>
                      <select
                        value={adv.persona}
                        disabled={isGeneratingAdvocacy}
                        onChange={(e) => handleUpdateAdvocate(idx, 'persona', e.target.value)}
                        className="bg-[#161F30] border border-[#22314D] text-xs text-white p-1.5 rounded outline-none cursor-pointer"
                      >
                        <option value="Founder/CEO">Founder / CEO (Strategic)</option>
                        <option value="Developer/Engineer">Developer / Engineer (Technical)</option>
                        <option value="Sales/Customer Support">Sales / CS (Customer Value)</option>
                      </select>
                    </div>
                  </div>

                  <div className="flex flex-col gap-1">
                    <label className="text-[9px] text-[#93A5C4] uppercase">Voice Style</label>
                    <select
                      value={adv.voice}
                      disabled={isGeneratingAdvocacy}
                      onChange={(e) => handleUpdateAdvocate(idx, 'voice', e.target.value as 'contrarian' | 'warm' | 'data' | 'punchy')}
                      className="bg-[#161F30] border border-[#22314D] text-xs text-white p-1.5 rounded outline-none cursor-pointer"
                    >
                      <option value="contrarian">Contrarian</option>
                      <option value="warm">Warm</option>
                      <option value="data">Data</option>
                      <option value="punchy">Punchy</option>
                    </select>
                  </div>

                  <div className="flex flex-col gap-1">
                    <label className="text-[9px] text-[#93A5C4] uppercase">Story Prompt / Context (Optional)</label>
                    <textarea
                      rows={2}
                      value={adv.storyPrompt || ''}
                      disabled={isGeneratingAdvocacy}
                      onChange={(e) => handleUpdateAdvocate(idx, 'storyPrompt', e.target.value)}
                      placeholder="e.g. I spent three nights fixing our state transitions in React."
                      className="w-full bg-[#161F30] border border-[#22314D] rounded-lg p-1.5 text-xs text-[#F3F4F6] focus:border-[#38BDF8] outline-none resize-none"
                    />
                    {(() => {
                      if (!adv.storyPrompt?.trim()) return null;
                      const specCheck = verifyAdvocacySpecificity(adv.storyPrompt, niche);
                      if (!specCheck.hasSpecifics) {
                        return (
                          <div className="text-[9px] text-yellow-400 font-mono italic leading-relaxed pt-1 max-w-full overflow-hidden text-ellipsis">
                            ⚠️ Thin input. Nudge: {specCheck.nudgeQuestion}
                          </div>
                        );
                      }
                      return null;
                    })()}
                  </div>
                </div>
              ))}
            </div>

            {/* Actions for advocacy package */}
            <div className="flex flex-col gap-2">
              {advocacyError && (
                <div className="p-3 bg-red-950/20 border border-red-900/50 text-red-400 rounded-lg text-xs">
                  {advocacyError}
                </div>
              )}
              {advocacyStatus && (
                <div className="p-2 bg-green-950/20 border border-green-900/50 text-green-400 rounded-lg text-xs font-mono">
                  {advocacyStatus}
                </div>
              )}

              {!isGeneratingAdvocacy ? (
                <button
                  type="button"
                  onClick={handleGenerateAdvocacy}
                  disabled={!_currentEditorText.trim() || advocates.some(a => !a.name.trim())}
                  className="w-full py-2 text-xs font-semibold bg-gradient-to-r from-[#0077B5] to-[#38BDF8] text-white rounded-lg hover:opacity-90 disabled:opacity-40 transition-opacity"
                >
                  Generate Advocacy Package
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handleCancelGeneration}
                  className="w-full py-2 text-xs font-semibold bg-red-950/40 border border-red-900 text-red-400 rounded-lg hover:bg-red-950/60 transition-colors animate-pulse"
                >
                  Stop Generating (Advocate {generatingAdvocateIndex !== null ? advocates[generatingAdvocateIndex]?.name : ''})
                </button>
              )}
            </div>
          </div>

          {/* Generated advocacy reshares */}
          {Object.keys(advocacyReshares).length > 0 && (
            <div className="space-y-4">
              <div className="text-xs font-semibold text-white">Generated Reshare Variants</div>
              <div className="space-y-4">
                {advocates.map((adv, i) => {
                  const reshare = advocacyReshares[i];
                  if (!reshare) return null;
                  
                  const isCurrentGenerating = generatingAdvocateIndex === i;
                  
                  return (
                    <div key={i} className="border border-[#22314D] rounded-xl p-4 bg-[#111A2E] space-y-3">
                      <div className="flex justify-between items-center">
                        <div className="text-xs font-bold text-white font-mono flex items-center gap-1.5">
                          <span>👤 {adv.name} ({adv.persona})</span>
                          {isCurrentGenerating && (
                            <span className="text-[10px] text-yellow-400 animate-pulse font-mono">(generating...)</span>
                          )}
                        </div>
                        {overlapScores[i] !== undefined && (
                          <span className={`font-mono font-bold text-[10px] px-1.5 py-0.5 rounded ${
                            overlapScores[i] < 0.35
                              ? 'bg-green-500/10 text-green-400'
                              : overlapScores[i] < 0.50
                              ? 'bg-yellow-500/10 text-yellow-400'
                              : 'bg-red-500/10 text-red-400'
                          }`}>
                            {(overlapScores[i] * 100).toFixed(0)}% Overlap
                          </span>
                        )}
                      </div>

                      {reshare.hooks && reshare.hooks.length > 0 && (
                        <div className="space-y-1.5">
                          <label className="text-[9px] uppercase tracking-wider text-[#93A5C4]">Hooks</label>
                          <div className="grid grid-cols-3 gap-1.5">
                            {reshare.hooks.map((h, hIdx) => (
                              <button
                                key={hIdx}
                                type="button"
                                onClick={() => {
                                  setAdvocacyReshares(prev => ({
                                    ...prev,
                                    [i]: {
                                      ...prev[i],
                                      selectedHookIndex: hIdx
                                    }
                                  }));
                                }}
                                className={`p-2 rounded border text-left text-[10px] leading-relaxed transition ${
                                  reshare.selectedHookIndex === hIdx
                                    ? 'bg-[#1E3A8A] border-[#38BDF8] text-white font-medium shadow'
                                    : 'bg-[#161F30] border-[#22314D] text-[#93A5C4] hover:border-[#38BDF8]/40 hover:bg-[#1E293B]'
                                }`}
                              >
                                <span className="font-bold text-[8px] block opacity-85">{h.family}</span>
                                <span className="line-clamp-2">{h.text}</span>
                              </button>
                            ))}
                          </div>
                        </div>
                      )}

                      <div className="bg-[#0B0F19] border border-[#22314D] rounded-lg p-3 text-xs font-sans text-[#F3F4F6] whitespace-pre-wrap max-h-[200px] overflow-y-auto leading-relaxed">
                        {reshare.hooks && reshare.hooks.length > 0 ? (
                          <>
                            <span className="text-[#38BDF8] font-semibold">
                              {reshare.hooks[reshare.selectedHookIndex]?.text || ''}
                            </span>
                            {`\n\n${reshare.body}\n\n${reshare.cta}\n\n${reshare.hashtags.join(' ')}`}
                          </>
                        ) : (
                          reshare.body
                        )}
                      </div>

                      {reshare.body && !isCurrentGenerating && (
                        <div className="flex gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              const chosenHook = reshare.hooks[reshare.selectedHookIndex]?.text || '';
                              const fullText = `${chosenHook}\n\n${reshare.body}\n\n${reshare.cta}\n\n${reshare.hashtags.join(' ')}`;
                              navigator.clipboard.writeText(fullText);
                              setAdvocacyStatus(`Copied ${adv.name}'s reshare variant to clipboard!`);
                              setTimeout(() => setAdvocacyStatus(''), 3000);
                            }}
                            className="flex-1 py-1 text-xs font-semibold bg-[#22314D] hover:bg-[#38BDF8] text-white rounded transition"
                          >
                            Copy Text
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              const chosenHook = reshare.hooks[reshare.selectedHookIndex]?.text || '';
                              const fullText = `${chosenHook}\n\n${reshare.body}\n\n${reshare.cta}\n\n${reshare.hashtags.join(' ')}`;
                              handleSaveAdvocateDraft(fullText);
                            }}
                            className="flex-1 py-1 text-xs font-semibold bg-[#131D31] hover:bg-[#22314D] text-[#38BDF8] rounded border border-[#22314D] transition"
                          >
                            Save as Draft
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
