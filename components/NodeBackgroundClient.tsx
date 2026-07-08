'use client';

import dynamic from 'next/dynamic';

/**
 * Client-side wrapper for NodeBackground canvas.
 * next/dynamic with ssr:false is only valid inside a 'use client' component.
 * The server page imports THIS wrapper, not NodeBackground directly.
 */
const NodeBackground = dynamic(() => import('./NodeBackground'), {
  ssr: false,
});

export default function NodeBackgroundClient() {
  return <NodeBackground />;
}
