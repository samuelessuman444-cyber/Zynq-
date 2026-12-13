import React, { useEffect, useState } from 'react';
import { resolveMediaUrl } from '../services/zynqDb';
import { TOPICS } from '../data/mockData';
import { TopicName } from '../types/zynq';

export function useResolvedMediaUrl(url?: string): {
  resolved: string | undefined;
  resolving: boolean;
} {
  const [resolved, setResolved] = useState<string | undefined>(() =>
    url && !url.startsWith('media://') ? url : undefined
  );
  const [resolving, setResolving] = useState<boolean>(() =>
    Boolean(url && url.startsWith('media://'))
  );

  useEffect(() => {
    let active = true;
    if (!url) {
      setResolved(undefined);
      setResolving(false);
      return;
    }
    if (!url.startsWith('media://')) {
      setResolved(url);
      setResolving(false);
      return;
    }
    setResolving(true);
    resolveMediaUrl(url)
      .then((res) => {
        if (active) {
          setResolved(res);
          setResolving(false);
        }
      })
      .catch(() => {
        if (active) {
          setResolved(undefined);
          setResolving(false);
        }
      });
    return () => {
      active = false;
    };
  }, [url]);

  return { resolved, resolving };
}

export const ResolvedImg: React.FC<
  React.ImgHTMLAttributes<HTMLImageElement> & { src?: string }
> = ({ src, className = '', onLoad, ...rest }) => {
  const { resolved, resolving } = useResolvedMediaUrl(src);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    setLoaded(false);
  }, [resolved]);

  if (resolving) {
    return (
      <div
        className={`${className} bg-[#141414] animate-pulse min-h-[140px]`}
        aria-hidden="true"
      />
    );
  }
  if (!resolved) return null;

  return (
    <img
      src={resolved}
      onLoad={(e) => {
        setLoaded(true);
        onLoad?.(e);
      }}
      className={`${className} transition-opacity duration-200 ${
        loaded ? 'opacity-100' : 'opacity-80'
      }`}
      {...rest}
    />
  );
};

export const RichCaption: React.FC<{
  text: string;
  onSelectTopic?: (topic: TopicName) => void;
  onSelectMention?: (handle: string) => void;
}> = ({ text, onSelectTopic, onSelectMention }) => {
  const parts = text.split(/([@#][a-zA-Z0-9_.]+)/g);

  return (
    <>
      {parts.map((part, idx) => {
        if (part.startsWith('@') && part.length > 2) {
          const handle = part.slice(1).toLowerCase();
          return (
            <button
              key={`${idx}-${part}`}
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onSelectMention?.(handle);
              }}
              className="text-[#FF6B35] hover:underline font-medium"
            >
              {part}
            </button>
          );
        }
        if (part.startsWith('#') && part.length > 2) {
          const rawTopic = part.slice(1).toLowerCase();
          const matchedTopic = TOPICS.find(
            (t) => t.toLowerCase() === rawTopic
          );
          if (matchedTopic) {
            return (
              <button
                key={`${idx}-${part}`}
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onSelectTopic?.(matchedTopic);
                }}
                className="text-[#D6C7B2] hover:underline font-medium"
              >
                {part}
              </button>
            );
          }
          return (
            <span key={`${idx}-${part}`} className="text-[#D6C7B2]">
              {part}
            </span>
          );
        }
        return <React.Fragment key={idx}>{part}</React.Fragment>;
      })}
    </>
  );
};

export const OrbitLogoMark: React.FC<{ size?: number }> = ({ size = 24 }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    aria-hidden="true"
    className="shrink-0"
  >
    <path
      d="M 19.8 14.8 A 9.2 9.2 0 1 1 18.2 5.4"
      stroke="#3A3734"
      strokeWidth="1.4"
      strokeLinecap="round"
    />
    <path
      d="M 8.2 8.2 H 15.6 L 8.2 15.8 H 14.8"
      stroke="#F5F2EA"
      strokeWidth="1.9"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <circle cx="18.6" cy="17.8" r="2" fill="#FF6B35" />
  </svg>
);

interface UserAvatarProps {
  name: string;
  initials: string;
  avatarUrl?: string;
  size?: 'xs' | 'sm' | 'md' | 'lg';
  online?: boolean;
}

const SIZE_MAP = {
  xs: 'w-7 h-7 text-[10px]',
  sm: 'w-8 h-8 text-[11px]',
  md: 'w-10 h-10 text-xs',
  lg: 'w-16 h-16 text-base',
};

export const UserAvatar: React.FC<UserAvatarProps> = ({
  name,
  initials,
  avatarUrl,
  size = 'sm',
  online,
}) => {
  const [failed, setFailed] = useState(false);
  const { resolved: resolvedAvatar } = useResolvedMediaUrl(avatarUrl);

  useEffect(() => {
    setFailed(false);
  }, [avatarUrl, resolvedAvatar]);

  return (
    <div className="relative shrink-0">
      {resolvedAvatar && !failed ? (
        <img
          key={resolvedAvatar}
          src={resolvedAvatar}
          alt={name}
          referrerPolicy="no-referrer"
          onError={() => setFailed(true)}
          className={`${SIZE_MAP[size]} rounded-full object-cover border border-[#262626] bg-[#1A1A1A]`}
        />
      ) : (
        <div
          aria-label={name}
          className={`${SIZE_MAP[size]} rounded-full bg-[#1C1B1A] border border-[#262626] flex items-center justify-center font-heading font-semibold text-[#D6C7B2] select-none`}
        >
          {initials}
        </div>
      )}
      {online && (
        <span
          title="Online"
          className="absolute bottom-0 right-0 w-2.5 h-2.5 rounded-full bg-[#FF6B35] border-2 border-[#0A0A0A]"
        />
      )}
    </div>
  );
};
