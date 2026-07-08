import React, { ComponentPropsWithoutRef, ReactNode } from 'react';
import Link from 'next/link';
import KPIStat from './KPIStat';
import GatesFunnel from './GatesFunnel';
import SignalHierarchy from './SignalHierarchy';
import ThreeLayerModel from './ThreeLayerModel';

const slugify = (text: string) => {
  return text
    .toLowerCase()
    .replace(/[^\w\s-]/g, '')
    .trim()
    .replace(/\s+/g, '-');
};

function getTextContent(children: ReactNode): string {
  if (!children) return '';
  if (typeof children === 'string') return children;
  if (typeof children === 'number') return String(children);
  if (Array.isArray(children)) {
    return children.map(getTextContent).join('');
  }
  if (React.isValidElement(children) && children.props) {
    return getTextContent((children.props as { children?: ReactNode }).children);
  }
  return '';
}

const Heading2 = ({ children, ...props }: ComponentPropsWithoutRef<'h2'>) => {
  const textContent = getTextContent(children);
  const id = slugify(textContent);
  return (
    <h2
      id={id}
      className="text-xl sm:text-2xl font-bold font-sans text-white mt-10 mb-4 border-b border-[rgba(148,171,255,0.06)] pb-2 scroll-mt-20"
      {...props}
    >
      {children}
    </h2>
  );
};

const Heading3 = ({ children, ...props }: ComponentPropsWithoutRef<'h3'>) => {
  const textContent = getTextContent(children);
  const id = slugify(textContent);
  return (
    <h3 id={id} className="text-base sm:text-lg font-bold font-sans text-[#60A5FA] mt-8 mb-3 scroll-mt-20" {...props}>
      {children}
    </h3>
  );
};

const CustomLink = ({ href, children, ...props }: ComponentPropsWithoutRef<'a'>) => {
  const isInternal = href && (href.startsWith('/') || href.startsWith('#'));
  if (isInternal) {
    return (
      <Link href={href} className="text-[#60A5FA] hover:text-[#4D8DFF] underline transition font-semibold" {...props as Omit<ComponentPropsWithoutRef<'a'>, 'href'>}>
        {children}
      </Link>
    );
  }
  return (
    <a href={href} target="_blank" rel="noopener noreferrer" className="text-[#60A5FA] hover:text-[#4D8DFF] underline transition font-semibold" {...props}>
      {children}
    </a>
  );
};

const CustomPre = ({ children, ...props }: ComponentPropsWithoutRef<'pre'>) => {
  return (
    <pre className="bg-[#070B14] border border-[rgba(148,171,255,0.10)] rounded-lg p-4 font-mono text-xs text-[#E8EDF7] overflow-x-auto my-6" {...props}>
      {children}
    </pre>
  );
};

export const blogMdxComponents = {
  KPIStat,
  GatesFunnel,
  SignalHierarchy,
  ThreeLayerModel,
  h2: Heading2,
  h3: Heading3,
  a: CustomLink,
  pre: CustomPre,
  p: (props: ComponentPropsWithoutRef<'p'>) => <p className="text-sm sm:text-base text-[#93A5C4] leading-relaxed mb-6 font-sans" {...props} />,
  ul: (props: ComponentPropsWithoutRef<'ul'>) => <ul className="list-disc pl-6 mb-6 space-y-2 text-sm sm:text-base text-[#93A5C4] font-sans" {...props} />,
  ol: (props: ComponentPropsWithoutRef<'ol'>) => <ol className="list-decimal pl-6 mb-6 space-y-2 text-sm sm:text-base text-[#93A5C4] font-sans" {...props} />,
  li: (props: ComponentPropsWithoutRef<'li'>) => <li className="leading-relaxed" {...props} />,
  blockquote: (props: ComponentPropsWithoutRef<'blockquote'>) => (
    <blockquote className="border-l-4 border-[#3B82F6] bg-[#131D31]/40 px-4 py-3 my-6 text-sm italic text-[#E8EDF7] rounded-r-lg font-sans" {...props} />
  ),
  code: (props: ComponentPropsWithoutRef<'code'>) => <code className="bg-[#131D31] px-1.5 py-0.5 rounded font-mono text-xs text-[#60A5FA]" {...props} />,
  strong: (props: ComponentPropsWithoutRef<'strong'>) => <strong className="font-semibold text-white font-sans" {...props} />,
};
