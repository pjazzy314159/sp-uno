//! Versioned Stage Practice session JSON for the React host.

use sp_uno_proto::{TabNote, HOP, SAMPLE_RATE};

use crate::stage_notes_json_for;

pub const SESSION_SCHEMA_VERSION: u32 = 1;

pub struct StageSessionExport<'a> {
    pub id: &'a str,
    pub title: &'a str,
    pub duration_s: f32,
    pub bpm: f32,
    pub bpm_confidence: f32,
    pub bpm_locked: bool,
    pub meter: &'a str,
    pub ascii_tab: &'a str,
    pub scale_line: &'a str,
    pub tempo_line: &'a str,
    pub notes: &'a [TabNote],
    pub tuning_id: &'a str,
    pub capo: u8,
    pub tuning: &'a [u8],
}

pub fn escape_json(value: &str) -> String {
    let mut out = String::with_capacity(value.len());
    for ch in value.chars() {
        match ch {
            '"' => out.push_str("\\\""),
            '\\' => out.push_str("\\\\"),
            '\n' => out.push_str("\\n"),
            '\r' => out.push_str("\\r"),
            '\t' => out.push_str("\\t"),
            c if c.is_control() => out.push_str(&format!("\\u{:04x}", c as u32)),
            c => out.push(c),
        }
    }
    out
}

fn json_f32(value: f32) -> String {
    if value.is_finite() {
        format!("{value:.6}")
    } else {
        "0".to_string()
    }
}

pub fn stage_session_json(session: &StageSessionExport<'_>) -> String {
    format!(
        concat!(
            "{{",
            "\"schemaVersion\":{},",
            "\"source\":\"engine\",",
            "\"id\":\"{}\",",
            "\"title\":\"{}\",",
            "\"sampleRate\":{},",
            "\"hop\":{},",
            "\"dtype\":\"f32\",",
            "\"durationS\":{},",
            "\"audioUrl\":\"/api/audio\",",
            "\"bpm\":{},",
            "\"bpmConfidence\":{},",
            "\"bpmLocked\":{},",
            "\"meter\":\"{}\",",
            "\"instrument\":\"guitar\",",
            "\"tuningId\":\"{}\",",
            "\"capo\":{},",
            "\"asciiTab\":\"{}\",",
            "\"scaleLine\":\"{}\",",
            "\"tempoLine\":\"{}\",",
            "\"notes\":{}",
            "}}"
        ),
        SESSION_SCHEMA_VERSION,
        escape_json(session.id),
        escape_json(session.title),
        SAMPLE_RATE,
        HOP,
        json_f32(session.duration_s.max(0.0)),
        json_f32(session.bpm),
        json_f32(session.bpm_confidence),
        if session.bpm_locked { "true" } else { "false" },
        escape_json(session.meter),
        escape_json(session.tuning_id),
        session.capo,
        escape_json(session.ascii_tab),
        escape_json(session.scale_line),
        escape_json(session.tempo_line),
        stage_notes_json_for(session.notes, session.tuning, session.capo),
    )
}

#[cfg(test)]
mod tests {
    use super::*;
    use sp_uno_proto::{NoteEvent, TabPos};

    fn playable() -> TabNote {
        TabNote {
            event: NoteEvent {
                t_on_s: 0.0,
                dur_s: 0.4,
                midi: 40,
                conf: 0.92,
            },
            pos: Some(TabPos {
                string: 0,
                fret: 0,
                conf: 0.9,
            }),
        }
    }

    fn weak() -> TabNote {
        TabNote {
            event: NoteEvent {
                t_on_s: 0.5,
                dur_s: 0.2,
                midi: 41,
                conf: 0.31,
            },
            pos: None,
        }
    }

    #[test]
    fn session_json_has_schema_and_engine_source() {
        let notes = [playable()];
        let json = stage_session_json(&StageSessionExport {
            id: "clip2",
            title: "clip2_phrase.wav",
            duration_s: 1.25,
            bpm: 120.0,
            bpm_confidence: 0.91,
            bpm_locked: true,
            meter: "4/4",
            ascii_tab: "e|--0--|",
            scale_line: "E minor pentatonic",
            tempo_line: "120 BPM  4/4",
            notes: &notes,
            tuning_id: "standard",
            capo: 0,
            tuning: &sp_uno_proto::STANDARD_TUNING,
        });
        assert!(json.contains("\"schemaVersion\":1"));
        assert!(json.contains("\"source\":\"engine\""));
        assert!(json.contains("\"sampleRate\":48000"));
        assert!(json.contains("\"hop\":480"));
        assert!(json.contains("\"audioUrl\":\"/api/audio\""));
        assert!(json.contains("\"ok\":true"));
        assert!(json.contains("\"string\":6"));
    }

    #[test]
    fn empty_notes_stay_empty() {
        let json = stage_session_json(&StageSessionExport {
            id: "empty",
            title: "empty.wav",
            duration_s: 0.0,
            bpm: 120.0,
            bpm_confidence: 0.0,
            bpm_locked: false,
            meter: "4/4",
            ascii_tab: "",
            scale_line: "incomplete",
            tempo_line: "free-time  conf 0.00",
            notes: &[],
            tuning_id: "standard",
            capo: 0,
            tuning: &sp_uno_proto::STANDARD_TUNING,
        });
        assert!(json.contains("\"notes\":[]"));
    }

    #[test]
    fn weak_notes_stay_unplaced() {
        let notes = [weak()];
        let json = stage_session_json(&StageSessionExport {
            id: "weak",
            title: "weak.wav",
            duration_s: 0.8,
            bpm: 96.0,
            bpm_confidence: 0.4,
            bpm_locked: false,
            meter: "4/4",
            ascii_tab: "e|--?--|",
            scale_line: "incomplete",
            tempo_line: "free-time  conf 0.40",
            notes: &notes,
            tuning_id: "standard",
            capo: 0,
            tuning: &sp_uno_proto::STANDARD_TUNING,
        });
        assert!(json.contains("\"ok\":false"));
        assert!(json.contains("\"string\":0"));
        assert!(json.contains("\"fret\":0"));
        assert!(json.contains("\"name\":\"?\""));
    }

    #[test]
    fn titles_escape_quotes_and_slashes() {
        assert_eq!(escape_json("a\"b\\c"), "a\\\"b\\\\c");
        let json = stage_session_json(&StageSessionExport {
            id: "q",
            title: "say \"hi\".wav",
            duration_s: 1.0,
            bpm: 100.0,
            bpm_confidence: 1.0,
            bpm_locked: true,
            meter: "3/4",
            ascii_tab: "",
            scale_line: "",
            tempo_line: "",
            notes: &[],
            tuning_id: "standard",
            capo: 0,
            tuning: &sp_uno_proto::STANDARD_TUNING,
        });
        assert!(json.contains("\"title\":\"say \\\"hi\\\".wav\""));
    }
}
