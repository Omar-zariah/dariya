'use client';
import { PortalError } from '@/components/portals/portal-boundaries';
export default function ErrorPage(props: { error: Error & { digest?: string }; reset: () => void }) { return <PortalError {...props} />; }
