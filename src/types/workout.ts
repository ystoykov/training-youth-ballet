export type TabId = 'weekly' | 'morning' | 'barre' | 'evening';

export interface VideoReference {
    youtubeId: string;
    author: string;
}

interface BaseExercise {
    id: string;
    title: string;
    cue: string;
    bilateral?: boolean;
    eyesClosed?: boolean;
    video?: VideoReference;
}

export interface TempoExercise extends BaseExercise {
    mode: 'tempo';
    sets: number;
    reps: number;
    upSec: number;
    holdSec: number;
    downSec: number;
    restSec: number;
}

export interface IntervalExercise extends BaseExercise {
    mode: 'interval';
    sets: number;
    workSec: number;
    restSec: number;
}

export interface BreathingExercise extends BaseExercise {
    mode: 'breathing';
    durationSec: number;
    inhaleSec: number;
    exhaleSec: number;
}

export type Exercise = TempoExercise | IntervalExercise | BreathingExercise;

export interface DayPlan {
    dayIndex: number; // 0 = Sun, 1 = Mon ... 6 = Sat
    label: string;
    focus: string;
    equipment: string[];
    exercises: Exercise[];
}

export interface HeelRiseEntry {
    date: string; // ISO YYYY-MM-DD
    leftReps: number;
    rightReps: number;
    notes?: string;
}