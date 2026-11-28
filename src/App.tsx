import { useEffect, useMemo, useState } from 'react';
import {
  Calendar,
  CheckCircle2,
  EyeOff,
  Moon,
  Pause,
  Play,
  Repeat,
  RotateCcw,
  SkipForward,
  Sparkles,
  Sun,
  Video,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { HEEL_RISE_TEST_VIDEO, WEEKLY_PLAN } from './data/weeklyPlan';
import { ROUTINES } from './data/routines';
import { useWakeLock } from './hooks/useWakeLock';
import { useWorkoutTimer } from './hooks/useWorkoutTimer';
import { VideoModal } from './components/VideoModal';
import type { Exercise, TabId, VideoReference } from './types/workout';

const CUSTOM_VIDEOS_KEY = 'ballet-timer-custom-videos-v1';

const TAB_CONFIG: { id: TabId; label: string; color: string }[] = [
  { id: 'weekly', label: '7-денний план', color: '#1e3a8a' },
  { id: 'morning', label: 'Ранок', color: '#0284c7' },
  { id: 'barre', label: 'Станок', color: '#334155' },
  { id: 'evening', label: 'Вечір', color: '#4338ca' },
];

function formatExerciseMeta(ex: Exercise): string {
  if (ex.mode === 'tempo') {
    return `${ex.sets}×${ex.reps} • темп ${ex.upSec}-${ex.holdSec}-${ex.downSec}с`;
  }
  if (ex.mode === 'interval') {
    return `${ex.sets} підх. × ${ex.workSec}с`;
  }
  return `${Math.round(ex.durationSec / 60)} хв • вдих ${ex.inhaleSec}с / видих ${ex.exhaleSec}с`;
}

export default function App() {
  const [activeTab, setActiveTab] = useState<TabId>('weekly');
  const [selectedDayIndex, setSelectedDayIndex] = useState<number>(() => new Date().getDay());
  const [selectedExerciseId, setSelectedExerciseId] = useState<string | null>(null);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [customVideos, setCustomVideos] = useState<Record<string, string>>(() => {
    try {
      const raw = localStorage.getItem(CUSTOM_VIDEOS_KEY);
      return raw ? (JSON.parse(raw) as Record<string, string>) : {};
    } catch {
      return {};
    }
  });
  const [modalVideo, setModalVideo] = useState<{
    id: string;
    title: string;
    cue: string;
    video: VideoReference;
  } | null>(null);

  const currentDayPlan = useMemo(
      () => WEEKLY_PLAN.find((d) => d.dayIndex === selectedDayIndex) ?? WEEKLY_PLAN[0],
      [selectedDayIndex]
  );

  const exercises: Exercise[] = useMemo(() => {
    if (activeTab === 'weekly') return currentDayPlan.exercises;
    return ROUTINES[activeTab].exercises;
  }, [activeTab, currentDayPlan]);

  const activeExercise = useMemo(() => {
    if (exercises.length === 0) return null;
    return exercises.find((e) => e.id === selectedExerciseId) ?? exercises[0];
  }, [exercises, selectedExerciseId]);

  const { state, start, pause, reset } = useWorkoutTimer(activeExercise, soundEnabled);
  useWakeLock(state.isRunning);

  // Update browser theme-color when switching tabs
  useEffect(() => {
    const color = TAB_CONFIG.find((t) => t.id === activeTab)?.color ?? '#1e3a8a';
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', color);
  }, [activeTab]);

  // Reset selected exercise when list changes
  useEffect(() => {
    setSelectedExerciseId(exercises[0]?.id ?? null);
  }, [exercises]);

  const handleOpenVideo = (id: string, title: string, cue: string, video: VideoReference) => {
    if (state.isRunning) pause();
    setModalVideo({ id, title, cue, video });
  };

  const handleSaveCustomVideo = (exerciseId: string, youtubeId: string | null) => {
    setCustomVideos((prev) => {
      const next = { ...prev };
      if (youtubeId) {
        next[exerciseId] = youtubeId;
      } else {
        delete next[exerciseId];
      }
      localStorage.setItem(CUSTOM_VIDEOS_KEY, JSON.stringify(next));
      return next;
    });
  };

  const handleNextExercise = () => {
    if (!activeExercise || exercises.length < 2) return;
    const idx = exercises.findIndex((e) => e.id === activeExercise.id);
    const next = exercises[(idx + 1) % exercises.length];
    setSelectedExerciseId(next.id);
  };

  const activeThemeColor = TAB_CONFIG.find((t) => t.id === activeTab)?.color ?? '#1e3a8a';

  return (
      <div className="min-h-screen bg-slate-50 pb-12 text-slate-900">
        {/* Header */}
        <header
            className="sticky top-0 z-20 px-4 pt-4 pb-3 text-white shadow-sm transition-colors"
            style={{ backgroundColor: activeThemeColor }}
        >
          <div className="mx-auto flex max-w-2xl items-center justify-between">
            <div>
              <h1 className="text-lg font-bold tracking-tight">Балетний таймер</h1>
              <p className="text-xs text-white/80">Стопа • Релеве • Виворотність • Станок</p>
            </div>
            <button
                type="button"
                onClick={() => setSoundEnabled((v) => !v)}
                className="rounded-xl bg-white/15 p-2.5 text-white hover:bg-white/25"
                aria-label={soundEnabled ? 'Вимкнути звук' : 'Увімкнути звук'}
            >
              {soundEnabled ? <Volume2 className="h-5 w-5" /> : <VolumeX className="h-5 w-5" />}
            </button>
          </div>

          {/* Navigation Tabs */}
          <nav className="mx-auto mt-3 grid max-w-2xl grid-cols-4 gap-1.5 rounded-xl bg-black/15 p-1">
            {TAB_CONFIG.map((tab) => {
              const isActive = activeTab === tab.id;
              return (
                  <button
                      key={tab.id}
                      type="button"
                      onClick={() => setActiveTab(tab.id)}
                      className={`flex items-center justify-center gap-1 rounded-lg px-2 py-2 text-xs font-medium transition ${
                          isActive ? 'bg-white text-slate-900 shadow-xs' : 'text-white/85 hover:bg-white/10'
                      }`}
                  >
                    {tab.id === 'weekly' && <Calendar className="h-3.5 w-3.5" />}
                    {tab.id === 'morning' && <Sun className="h-3.5 w-3.5" />}
                    {tab.id === 'barre' && <Sparkles className="h-3.5 w-3.5" />}
                    {tab.id === 'evening' && <Moon className="h-3.5 w-3.5" />}
                    <span className="truncate">{tab.label}</span>
                  </button>
              );
            })}
          </nav>
        </header>

        <main className="mx-auto max-w-2xl space-y-5 px-4 pt-4">
          {/* Day Selector for Weekly Plan */}
          {activeTab === 'weekly' && (
              <section className="space-y-2">
                <div className="flex gap-1.5 overflow-x-auto pb-1">
                  {WEEKLY_PLAN.map((day) => {
                    const isSelected = day.dayIndex === selectedDayIndex;
                    return (
                        <button
                            key={day.dayIndex}
                            type="button"
                            onClick={() => setSelectedDayIndex(day.dayIndex)}
                            className={`shrink-0 rounded-xl px-3.5 py-2 text-xs font-semibold transition ${
                                isSelected
                                    ? 'bg-blue-900 text-white shadow-xs'
                                    : 'bg-white text-slate-600 ring-1 ring-slate-200 hover:bg-slate-100'
                            }`}
                        >
                          {day.label}
                        </button>
                    );
                  })}
                </div>
                <div className="rounded-2xl bg-white p-3.5 shadow-xs ring-1 ring-slate-200/80">
                  <p className="text-sm font-semibold text-slate-900">{currentDayPlan.focus}</p>
                  {currentDayPlan.equipment.length > 0 && (
                      <p className="mt-1 text-xs text-slate-500">
                        Інвентар: {currentDayPlan.equipment.join(' • ')}
                      </p>
                  )}
                </div>
              </section>
          )}

          {/* Routine Header */}
          {activeTab !== 'weekly' && (
              <section className="rounded-2xl bg-white p-4 shadow-xs ring-1 ring-slate-200/80">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="text-base font-bold text-slate-900">{ROUTINES[activeTab].title}</h2>
                  <span className="shrink-0 rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-700">
                {ROUTINES[activeTab].durationLabel}
              </span>
                </div>
                <p className="mt-1 text-xs text-slate-600">{ROUTINES[activeTab].subtitle}</p>
                {ROUTINES[activeTab].safetyNote && (
                    <p className="mt-2.5 rounded-xl bg-amber-50 p-2.5 text-xs text-amber-900">
                      ⚠️ {ROUTINES[activeTab].safetyNote}
                    </p>
                )}
              </section>
          )}

          {/* Sunday Rest / Heel Rise Test */}
          {activeTab === 'weekly' && exercises.length === 0 && (
              <section className="rounded-2xl bg-white p-5 text-center shadow-xs ring-1 ring-slate-200/80">
                <CheckCircle2 className="mx-auto h-10 w-10 text-emerald-500" />
                <h2 className="mt-2 text-lg font-bold text-slate-900">День повного відновлення</h2>
                <p className="mt-1 text-sm text-slate-600">
                  М’язи стоп і глибокі ротатори ростуть саме під час відпочинку. Раз на 3–4 тижні можна
                  провести тест прогресу <strong>Heel Rise Test</strong> (мета: 25 чистих підйомів на
                  кожній нозі).
                </p>
                <button
                    type="button"
                    onClick={() =>
                        handleOpenVideo(
                            'heel-rise-test',
                            'Тест прогресу: Heel Rise Test (25 підйомів)',
                            'Виконуйте повільні підйоми на одній нозі біля опори на максимальну висоту без завалу стопи.',
                            HEEL_RISE_TEST_VIDEO
                        )
                    }
                    className="mt-4 inline-flex items-center gap-2 rounded-xl bg-blue-900 px-4 py-2.5 text-sm font-medium text-white hover:bg-blue-800"
                >
                  <Video className="h-4 w-4" />
                  Відео-приклад тесту
                </button>
              </section>
          )}

          {/* Active Timer Card */}
          {activeExercise && (
              <section className="rounded-3xl bg-white p-5 shadow-sm ring-1 ring-slate-200/80">
                <div className="flex items-start justify-between gap-3">
                  <div>
                <span className="inline-block rounded-full bg-blue-50 px-2.5 py-0.5 text-xs font-semibold text-blue-800">
                  {state.phaseLabel}
                </span>
                    <h2 className="mt-1.5 text-lg font-bold text-slate-900">{activeExercise.title}</h2>
                  </div>
                  {activeExercise.video && (
                      <button
                          type="button"
                          onClick={() =>
                              handleOpenVideo(
                                  activeExercise.id,
                                  activeExercise.title,
                                  activeExercise.cue,
                                  activeExercise.video!
                              )
                          }
                          className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-slate-100 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-200"
                      >
                        <Video className="h-4 w-4 text-red-600" />
                        Відео
                      </button>
                  )}
                </div>

                {/* Big Countdown */}
                <div className="my-6 text-center">
                  <div className="font-mono text-6xl font-extrabold tracking-tight text-slate-900">
                    {state.secondsLeft}
                    <span className="ml-1 text-2xl font-semibold text-slate-400">с</span>
                  </div>
                  <div className="mt-2 flex items-center justify-center gap-4 text-xs font-medium text-slate-500">
                    {activeExercise.mode === 'breathing' ? (
                        <span>Залишилось усього: {state.totalRemainingSec} с</span>
                    ) : (
                        <>
                    <span>
                      Підхід: <strong className="text-slate-800">{state.currentSet}</strong> /{' '}
                      {state.totalSets}
                    </span>
                          {activeExercise.mode === 'tempo' && (
                              <span>
                        Повтор: <strong className="text-slate-800">{state.currentRep}</strong> /{' '}
                                {state.totalReps}
                      </span>
                          )}
                        </>
                    )}
                  </div>
                </div>

                {/* Cue & Badges */}
                <p className="rounded-xl bg-slate-50 p-3 text-xs leading-relaxed text-slate-700">
                  {activeExercise.cue}
                </p>
                <div className="mt-2.5 flex flex-wrap gap-2">
                  {activeExercise.bilateral && (
                      <span className="inline-flex items-center gap-1 rounded-lg bg-indigo-50 px-2.5 py-1 text-xs font-medium text-indigo-700">
                  <Repeat className="h-3.5 w-3.5" /> На обидві сторони
                </span>
                  )}
                  {activeExercise.eyesClosed && (
                      <span className="inline-flex items-center gap-1 rounded-lg bg-amber-50 px-2.5 py-1 text-xs font-medium text-amber-800">
                  <EyeOff className="h-3.5 w-3.5" /> Із заплющеними очима
                </span>
                  )}
                </div>

                {/* Controls */}
                <div className="mt-5 grid grid-cols-4 gap-2">
                  <button
                      type="button"
                      onClick={state.isRunning ? pause : start}
                      className="col-span-2 flex items-center justify-center gap-2 rounded-2xl py-3.5 text-sm font-bold text-white shadow-xs transition active:scale-[0.98]"
                      style={{ backgroundColor: activeThemeColor }}
                  >
                    {state.isRunning ? (
                        <>
                          <Pause className="h-5 w-5" /> Пауза
                        </>
                    ) : (
                        <>
                          <Play className="h-5 w-5" /> Старт
                        </>
                    )}
                  </button>
                  <button
                      type="button"
                      onClick={reset}
                      className="flex items-center justify-center gap-1.5 rounded-2xl bg-slate-100 py-3.5 text-xs font-semibold text-slate-700 hover:bg-slate-200"
                  >
                    <RotateCcw className="h-4 w-4" /> Скинути
                  </button>
                  <button
                      type="button"
                      onClick={handleNextExercise}
                      className="flex items-center justify-center gap-1.5 rounded-2xl bg-slate-100 py-3.5 text-xs font-semibold text-slate-700 hover:bg-slate-200"
                  >
                    <SkipForward className="h-4 w-4" /> Далі
                  </button>
                </div>
              </section>
          )}

          {/* Exercise List */}
          {exercises.length > 0 && (
              <section className="space-y-2">
                <h3 className="px-1 text-xs font-bold tracking-wider text-slate-500 uppercase">
                  Список вправ ({exercises.length})
                </h3>
                <div className="space-y-2">
                  {exercises.map((ex, index) => {
                    const isSelected = activeExercise?.id === ex.id;
                    return (
                        <div
                            key={ex.id}
                            onClick={() => setSelectedExerciseId(ex.id)}
                            className={`cursor-pointer rounded-2xl bg-white p-3.5 transition ring-1 ${
                                isSelected
                                    ? 'ring-2 ring-blue-600 shadow-xs'
                                    : 'ring-slate-200/80 hover:bg-slate-50'
                            }`}
                        >
                          <div className="flex items-start justify-between gap-3">
                            <div>
                              <p className="text-sm font-semibold text-slate-900">
                                {index + 1}. {ex.title}
                              </p>
                              <p className="mt-0.5 text-xs text-slate-500">{formatExerciseMeta(ex)}</p>
                            </div>
                            {ex.video && (
                                <button
                                    type="button"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      handleOpenVideo(ex.id, ex.title, ex.cue, ex.video!);
                                    }}
                                    className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-slate-100 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-200"
                                >
                                  <Video className="h-3.5 w-3.5 text-red-600" />
                                  Відео
                                </button>
                            )}
                          </div>
                        </div>
                    );
                  })}
                </div>
              </section>
          )}
        </main>

        {/* Video Modal */}
        {modalVideo && (
            <VideoModal
                title={modalVideo.title}
                cue={modalVideo.cue}
                defaultVideo={modalVideo.video}
                customVideoId={customVideos[modalVideo.id]}
                onSaveCustomId={(ytId) => handleSaveCustomVideo(modalVideo.id, ytId)}
                onClose={() => setModalVideo(null)}
            />
        )}
      </div>
  );
}