import {
  FileArchive,
  FileAudio,
  FileBox,
  FileCode2,
  FileImage,
  FileText,
  FileVideo,
} from 'lucide-react';
import type { FileCategory } from '../types';

interface FileTypeIconProps {
  category: FileCategory;
  className?: string;
}

export function FileTypeIcon({ category, className = 'w-5 h-5' }: FileTypeIconProps) {
  switch (category) {
    case 'video':
      return <FileVideo className={`${className} text-rose-600 dark:text-rose-400`} aria-hidden="true" />;
    case 'audio':
      return <FileAudio className={`${className} text-amber-600 dark:text-amber-400`} aria-hidden="true" />;
    case 'document':
      return <FileText className={`${className} text-sky-600 dark:text-sky-400`} aria-hidden="true" />;
    case 'archive':
      return <FileArchive className={`${className} text-teal-600 dark:text-teal-400`} aria-hidden="true" />;
    case 'software':
      return <FileCode2 className={`${className} text-slate-700 dark:text-slate-300`} aria-hidden="true" />;
    case 'image':
      return <FileImage className={`${className} text-emerald-600 dark:text-emerald-400`} aria-hidden="true" />;
    case 'other':
    default:
      return <FileBox className={`${className} text-slate-500 dark:text-slate-400`} aria-hidden="true" />;
  }
}

export function getCategoryIconBg(category: FileCategory): string {
  switch (category) {
    case 'video':
      return 'bg-rose-50 dark:bg-rose-950/60';
    case 'audio':
      return 'bg-amber-50 dark:bg-amber-950/60';
    case 'document':
      return 'bg-sky-50 dark:bg-sky-950/60';
    case 'archive':
      return 'bg-teal-50 dark:bg-teal-950/60';
    case 'software':
      return 'bg-slate-100 dark:bg-slate-800';
    case 'image':
      return 'bg-emerald-50 dark:bg-emerald-950/60';
    case 'other':
    default:
      return 'bg-slate-100 dark:bg-slate-800';
  }
}
