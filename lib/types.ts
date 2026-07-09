export type Match = { id: string; stage: string; match_date: string; kickoff_time: string; team_a: string; team_b: string; team_a_flag: string; team_b_flag: string; status: 'scheduled' | 'live' | 'complete'; winner: string | null; };
export type Player = { id: string; name: string; device_id: string; created_at: string; };
export type Prediction = { id?: string; player_id: string; match_id: string; pick: string; created_at?: string; };
export type Leader = { player_id: string; name: string; points: number; predictions: number; correct: number; accuracy: number; };
