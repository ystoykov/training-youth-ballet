import { useCallback, useEffect, useState } from 'react';
import type { Exercise } from '../types/workout';
import { playTone, unlockAudio } from '../utils/audio';

export type TimerPhase = 'idle' | 'up' | 'hold' | 'down' | 'work' | 'rest' | 'inhale' | 'exhale' | 'done';

export interface TimerState {
    phase: TimerPhase;
    phaseLabel: string;
    secondsLeft: number;
    currentSet: number;
    totalSets: number;
    currentRep: number;
    totalReps: number;
    totalRemainingSec: number;
    isRunning: boolean;
}

const PHASE_LABELS: Record<TimerPhase, string> = {
    idle: 'Готовність',
    up: 'Підйом',
    hold: 'Утримання',
    down: 'Опускання',
    work: 'Робота',
    rest: 'Відпочинок',
    inhale: 'Вдих',
    exhale: 'Видих',
    done: 'Завершено!',
};

function createInitialState(exercise: Exercise | null): TimerState {
    if (!exercise) {
        return {
            phase: 'idle',
            phaseLabel: PHASE_LABELS.idle,
            secondsLeft: 0,
            currentSet: 1,
            totalSets: 1,
            currentRep: 1,
            totalReps: 1,
            totalRemainingSec: 0,
            isRunning: false,
        };
    }

    if (exercise.mode === 'tempo') {
        return {
            phase: 'idle',
            phaseLabel: PHASE_LABELS.idle,
            secondsLeft: exercise.upSec,
            currentSet: 1,
            totalSets: exercise.sets,
            currentRep: 1,
            totalReps: exercise.reps,
            totalRemainingSec: 0,
            isRunning: false,
        };
    }

    if (exercise.mode === 'interval') {
        return {
            phase: 'idle',
            phaseLabel: PHASE_LABELS.idle,
            secondsLeft: exercise.workSec,
            currentSet: 1,
            totalSets: exercise.sets,
            currentRep: 1,
            totalReps: 1,
            totalRemainingSec: 0,
            isRunning: false,
        };
    }

    return {
        phase: 'idle',
        phaseLabel: PHASE_LABELS.idle,
        secondsLeft: exercise.inhaleSec,
        currentSet: 1,
        totalSets: 1,
        currentRep: 1,
        totalReps: 1,
        totalRemainingSec: exercise.durationSec,
        isRunning: false,
    };
}

export function useWorkoutTimer(exercise: Exercise | null, soundEnabled: boolean) {
    const [state, setState] = useState<TimerState>(() => createInitialState(exercise));

    useEffect(() => {
        setState(createInitialState(exercise));
    }, [exercise]);

    const start = useCallback(() => {
        if (!exercise) return;
        unlockAudio();

        setState((prev) => {
            if (prev.phase === 'idle' || prev.phase === 'done') {
                const fresh = createInitialState(exercise);
                const firstPhase: TimerPhase =
                    exercise.mode === 'tempo' ? 'up' : exercise.mode === 'interval' ? 'work' : 'inhale';
                playTone('start', soundEnabled);
                return {
                    ...fresh,
                    phase: firstPhase,
                    phaseLabel: PHASE_LABELS[firstPhase],
                    isRunning: true,
                };
            }
            return { ...prev, isRunning: true };
        });
    }, [exercise, soundEnabled]);

    const pause = useCallback(() => {
        setState((prev) => ({ ...prev, isRunning: false }));
    }, []);

    const reset = useCallback(() => {
        setState(createInitialState(exercise));
    }, [exercise]);

    useEffect(() => {
        if (!state.isRunning || !exercise) return;

        const timer = window.setInterval(() => {
            setState((prev) => {
                if (!prev.isRunning) return prev;

                // Breathing mode
                if (exercise.mode === 'breathing') {
                    const nextTotal = prev.totalRemainingSec - 1;
                    if (nextTotal <= 0) {
                        playTone('done', soundEnabled);
                        return {
                            ...prev,
                            phase: 'done',
                            phaseLabel: PHASE_LABELS.done,
                            secondsLeft: 0,
                            totalRemainingSec: 0,
                            isRunning: false,
                        };
                    }
                    if (prev.secondsLeft > 1) {
                        return { ...prev, secondsLeft: prev.secondsLeft - 1, totalRemainingSec: nextTotal };
                    }
                    const nextPhase: TimerPhase = prev.phase === 'inhale' ? 'exhale' : 'inhale';
                    playTone(nextPhase === 'inhale' ? 'start' : 'down', soundEnabled);
                    return {
                        ...prev,
                        phase: nextPhase,
                        phaseLabel: PHASE_LABELS[nextPhase],
                        secondsLeft: nextPhase === 'inhale' ? exercise.inhaleSec : exercise.exhaleSec,
                        totalRemainingSec: nextTotal,
                    };
                }

                // Tick down current phase
                if (prev.secondsLeft > 1) {
                    return { ...prev, secondsLeft: prev.secondsLeft - 1 };
                }

                // Interval mode transitions
                if (exercise.mode === 'interval') {
                    if (prev.phase === 'work') {
                        if (prev.currentSet >= exercise.sets) {
                            playTone('done', soundEnabled);
                            return { ...prev, phase: 'done', phaseLabel: PHASE_LABELS.done, secondsLeft: 0, isRunning: false };
                        }
                        if (exercise.restSec > 0) {
                            playTone('rest', soundEnabled);
                            return {
                                ...prev,
                                phase: 'rest',
                                phaseLabel: PHASE_LABELS.rest,
                                secondsLeft: exercise.restSec,
                            };
                        }
                        playTone('start', soundEnabled);
                        return {
                            ...prev,
                            phase: 'work',
                            phaseLabel: PHASE_LABELS.work,
                            currentSet: prev.currentSet + 1,
                            secondsLeft: exercise.workSec,
                        };
                    }

                    // From rest -> next work set
                    playTone('start', soundEnabled);
                    return {
                        ...prev,
                        phase: 'work',
                        phaseLabel: PHASE_LABELS.work,
                        currentSet: prev.currentSet + 1,
                        secondsLeft: exercise.workSec,
                    };
                }

                // Tempo mode transitions
                if (prev.phase === 'up') {
                    if (exercise.holdSec > 0) {
                        playTone('hold', soundEnabled);
                        return { ...prev, phase: 'hold', phaseLabel: PHASE_LABELS.hold, secondsLeft: exercise.holdSec };
                    }
                    playTone('down', soundEnabled);
                    return { ...prev, phase: 'down', phaseLabel: PHASE_LABELS.down, secondsLeft: exercise.downSec };
                }

                if (prev.phase === 'hold') {
                    playTone('down', soundEnabled);
                    return { ...prev, phase: 'down', phaseLabel: PHASE_LABELS.down, secondsLeft: exercise.downSec };
                }

                if (prev.phase === 'down') {
                    if (prev.currentRep < exercise.reps) {
                        playTone('start', soundEnabled);
                        return {
                            ...prev,
                            phase: 'up',
                            phaseLabel: PHASE_LABELS.up,
                            currentRep: prev.currentRep + 1,
                            secondsLeft: exercise.upSec,
                        };
                    }
                    if (prev.currentSet < exercise.sets) {
                        playTone('rest', soundEnabled);
                        return {
                            ...prev,
                            phase: 'rest',
                            phaseLabel: PHASE_LABELS.rest,
                            secondsLeft: exercise.restSec > 0 ? exercise.restSec : 5,
                        };
                    }
                    playTone('done', soundEnabled);
                    return { ...prev, phase: 'done', phaseLabel: PHASE_LABELS.done, secondsLeft: 0, isRunning: false };
                }

                // From rest -> next set
                playTone('start', soundEnabled);
                return {
                    ...prev,
                    phase: 'up',
                    phaseLabel: PHASE_LABELS.up,
                    currentSet: prev.currentSet + 1,
                    currentRep: 1,
                    secondsLeft: exercise.upSec,
                };
            });
        }, 1000);

        return () => window.clearInterval(timer);
    }, [state.isRunning, exercise, soundEnabled]);

    return { state, start, pause, reset };
}