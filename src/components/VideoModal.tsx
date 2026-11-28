import { useState } from 'react';
import { ExternalLink, RotateCcw, X } from 'lucide-react';
import type { VideoReference } from '../types/workout';

interface VideoModalProps {
    title: string;
    cue: string;
    defaultVideo: VideoReference;
    customVideoId?: string;
    onSaveCustomId: (youtubeId: string | null) => void;
    onClose: () => void;
}

function extractYouTubeId(input: string): string | null {
    const trimmed = input.trim();
    if (/^[a-zA-Z0-9_-]{11}$/.test(trimmed)) return trimmed;
    const match = trimmed.match(
        /(?:youtu\.be\/|youtube\.com\/(?:watch\?v=|embed\/|shorts\/))([a-zA-Z0-9_-]{11})/
    );
    return match ? match[1] : null;
}

export function VideoModal({
                               title,
                               cue,
                               defaultVideo,
                               customVideoId,
                               onSaveCustomId,
                               onClose,
                           }: VideoModalProps) {
    const [urlInput, setUrlInput] = useState('');
    const [error, setError] = useState('');

    const activeId = customVideoId || defaultVideo.youtubeId;
    const watchUrl = `https://www.youtube.com/watch?v=${activeId}`;

    const handleSave = () => {
        const parsed = extractYouTubeId(urlInput);
        if (!parsed) {
            setError('Вставте коректне посилання на YouTube або 11-символьний ID.');
            return;
        }
        setError('');
        setUrlInput('');
        onSaveCustomId(parsed);
    };

    return (
        <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/70 p-4 backdrop-blur-xs"
            onClick={onClose}
        >
            <div
                className="w-full max-w-xl overflow-hidden rounded-2xl bg-white shadow-2xl"
                onClick={(e) => e.stopPropagation()}
            >
                <div className="flex items-start justify-between gap-3 border-b border-slate-100 p-4">
                    <div>
                        <h3 className="text-base font-semibold text-slate-900">{title}</h3>
                        <p className="text-xs text-slate-500">
                            {customVideoId ? 'Власне відео' : `Автор: ${defaultVideo.author}`}
                        </p>
                    </div>
                    <button
                        type="button"
                        onClick={onClose}
                        className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                        aria-label="Закрити"
                    >
                        <X className="h-5 w-5" />
                    </button>
                </div>

                <div className="aspect-video w-full bg-black">
                    <iframe
                        className="h-full w-full"
                        src={`https://www.youtube-nocookie.com/embed/${activeId}?rel=0`}
                        title={title}
                        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                        allowFullScreen
                    />
                </div>

                <div className="space-y-3 p-4">
                    <p className="rounded-xl bg-slate-50 p-3 text-sm text-slate-700">{cue}</p>

                    <div className="flex flex-wrap items-center justify-between gap-2">
                        <a
                            href={watchUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1.5 rounded-lg bg-red-50 px-3 py-2 text-xs font-medium text-red-700 hover:bg-red-100"
                        >
                            <ExternalLink className="h-4 w-4" />
                            Відкрити в YouTube
                        </a>

                        {customVideoId && (
                            <button
                                type="button"
                                onClick={() => onSaveCustomId(null)}
                                className="inline-flex items-center gap-1.5 rounded-lg bg-slate-100 px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-200"
                            >
                                <RotateCcw className="h-3.5 w-3.5" />
                                Повернути стандартне
                            </button>
                        )}
                    </div>

                    <div className="border-t border-slate-100 pt-3">
                        <label className="mb-1.5 block text-xs font-medium text-slate-600">
                            Замінити на своє YouTube-посилання (збережеться на пристрої):
                        </label>
                        <div className="flex gap-2">
                            <input
                                type="text"
                                value={urlInput}
                                onChange={(e) => setUrlInput(e.target.value)}
                                placeholder="https://youtu.be/... або youtube.com/watch?v=..."
                                className="flex-1 rounded-lg border border-slate-200 px-3 py-2 text-xs focus:border-blue-500 focus:outline-none"
                            />
                            <button
                                type="button"
                                onClick={handleSave}
                                className="rounded-lg bg-slate-900 px-3 py-2 text-xs font-medium text-white hover:bg-slate-800"
                            >
                                Зберегти
                            </button>
                        </div>
                        {error && <p className="mt-1 text-xs text-red-600">{error}</p>}
                    </div>
                </div>
            </div>
        </div>
    );
}