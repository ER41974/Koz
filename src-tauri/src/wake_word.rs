//! Detects the spoken command that ends a dictation, e.g. "… Jarvis 3".
//!
//! Speech engines punctuate and spell things their own way: "Jarvis, trois.",
//! "Jarvis-3", "Jervis 3!". Matching therefore works on words, not on raw text.

use crate::settings::KozMode;
use std::ops::Range;

/// Words people naturally insert between the wake word and the trigger.
const FILLERS: [&str; 4] = ["mode", "numéro", "numero", "number"];

/// Below this length, one wrong letter could be an entirely different word.
const MIN_FUZZY_LEN: usize = 5;

/// Returns the text without the command, and the mode it selects.
pub fn detect<'a>(text: &str, prefix: &str, modes: &'a [KozMode]) -> Option<(String, &'a KozMode)> {
    let prefix = tokenize(prefix);
    if prefix.is_empty() {
        return None;
    }
    let words = tokenize(text);

    modes
        .iter()
        .filter(|mode| mode.enabled)
        .filter_map(|mode| {
            let start = match_end(&words, &prefix, &tokenize(&mode.wake_suffix))?;
            Some((start, mode))
        })
        // With triggers "1" and "2 1", the longest command wins.
        .min_by_key(|(start, _)| *start)
        .map(|(start, mode)| (strip_command(text, start), mode))
}

/// Byte offset where the command starts, if `words` ends with it.
fn match_end(words: &[Word], prefix: &[Word], trigger: &[Word]) -> Option<usize> {
    if trigger.is_empty() {
        return None;
    }
    let (rest, spoken) = words.split_at(words.len().checked_sub(trigger.len())?);
    if !spoken.iter().zip(trigger).all(|(a, b)| same_trigger(a, b)) {
        return None;
    }
    let rest = match rest.split_last() {
        Some((last, before)) if FILLERS.contains(&last.text.as_str()) => before,
        _ => rest,
    };
    let command = &rest[rest.len().checked_sub(prefix.len())?..];
    command
        .iter()
        .zip(prefix)
        .all(|(a, b)| same_wake_word(&a.text, &b.text))
        .then(|| command[0].range.start)
}

fn same_trigger(a: &Word, b: &Word) -> bool {
    a.text == b.text || matches!((number(&a.text), number(&b.text)), (Some(x), Some(y)) if x == y)
}

fn same_wake_word(heard: &str, expected: &str) -> bool {
    heard == expected
        || (expected.chars().count() >= MIN_FUZZY_LEN && strsim::levenshtein(heard, expected) <= 1)
}

fn number(word: &str) -> Option<u32> {
    let value = match word {
        "zéro" | "zero" => 0,
        "un" | "une" | "one" => 1,
        "deux" | "two" => 2,
        "trois" | "three" => 3,
        "quatre" | "four" => 4,
        "cinq" | "five" => 5,
        "six" => 6,
        "sept" | "seven" => 7,
        "huit" | "eight" => 8,
        "neuf" | "nine" => 9,
        "dix" | "ten" => 10,
        digits => return digits.parse().ok(),
    };
    Some(value)
}

struct Word {
    text: String,
    range: Range<usize>,
}

/// Splits into lowercase runs of letters or of digits, so "Jarvis-3" and
/// "Jarvis3" read like "Jarvis 3".
fn tokenize(text: &str) -> Vec<Word> {
    let mut words: Vec<Word> = Vec::new();
    let mut previous: Option<bool> = None;
    for (index, c) in text.char_indices() {
        if !c.is_alphanumeric() {
            previous = None;
            continue;
        }
        let is_digit = c.is_numeric();
        if previous != Some(is_digit) {
            words.push(Word {
                text: String::new(),
                range: index..index,
            });
        }
        if let Some(word) = words.last_mut() {
            word.text.extend(c.to_lowercase());
            word.range.end = index + c.len_utf8();
        }
        previous = Some(is_digit);
    }
    words
}

/// Drops the command along with the separator that introduced it, but keeps
/// the punctuation that ends the last sentence.
fn strip_command(text: &str, start: usize) -> String {
    text[..start]
        .trim_end_matches(|c: char| c.is_whitespace() || ",;:-–—(\"«“".contains(c))
        .to_string()
}

#[cfg(test)]
mod tests {
    use super::*;

    fn mode(suffix: &str) -> KozMode {
        KozMode {
            id: format!("mode_{suffix}"),
            name: suffix.to_string(),
            wake_suffix: suffix.to_string(),
            prompt_id: None,
            enabled: true,
        }
    }

    fn run(text: &str) -> Option<(String, String)> {
        let modes = [mode("1"), mode("3"), mode("mail")];
        detect(text, "Jarvis", &modes).map(|(text, mode)| (text, mode.wake_suffix.clone()))
    }

    fn found(text: &str, suffix: &str) -> Option<(String, String)> {
        Some((text.to_string(), suffix.to_string()))
    }

    #[test]
    fn matches_what_speech_engines_write() {
        for spoken in [
            "Bonjour à tous. Jarvis 3",
            "Bonjour à tous. Jarvis 3.",
            "Bonjour à tous. Jarvis, 3.",
            "Bonjour à tous. Jarvis, trois !",
            "Bonjour à tous. jarvis three",
            "Bonjour à tous. Jarvis-3",
            "Bonjour à tous. Jarvis3.",
            "Bonjour à tous. Jarvis mode 3.",
            "Bonjour à tous. Jarvis, numéro trois.",
            "Bonjour à tous. Jervis 3.",
            "Bonjour à tous. \"Jarvis 3\"",
        ] {
            assert_eq!(run(spoken), found("Bonjour à tous.", "3"), "{spoken}");
        }
    }

    #[test]
    fn drops_the_separator_before_the_command() {
        assert_eq!(
            run("Merci pour tout, Jarvis 1."),
            found("Merci pour tout", "1")
        );
        assert_eq!(run("Tu viens ? Jarvis 1."), found("Tu viens ?", "1"));
    }

    #[test]
    fn matches_word_triggers() {
        assert_eq!(run("À demain. Jarvis, mail."), found("À demain.", "mail"));
    }

    #[test]
    fn command_alone_leaves_no_text() {
        assert_eq!(run("Jarvis 1."), found("", "1"));
    }

    #[test]
    fn ignores_everything_else() {
        for text in [
            "",
            "Jarvis",
            "3",
            "Jarvis 3 est un bon robot.",
            "J'ai vu trois films.",
            "Jarvis 7.",
            "Jarvis 13.",
            "Le service 3",
        ] {
            assert_eq!(run(text), None, "{text}");
        }
    }

    #[test]
    fn short_wake_words_must_be_exact() {
        let modes = [mode("1")];
        assert!(detect("Fini. Koz 1.", "Koz", &modes).is_some());
        assert!(detect("La pause de 1", "Koz", &modes).is_none());
        assert!(detect("J'en veux, ose 1", "Koz", &modes).is_none());
    }

    #[test]
    fn multi_word_prefix_and_longest_trigger_win() {
        let modes = [mode("1"), mode("mail 1")];
        let (text, found) = detect("Salut. Ok Koz, mail 1.", "ok koz", &modes).unwrap();
        assert_eq!(
            (text.as_str(), found.wake_suffix.as_str()),
            ("Salut.", "mail 1")
        );
    }

    #[test]
    fn disabled_modes_and_empty_settings_never_match() {
        let mut off = mode("1");
        off.enabled = false;
        assert!(detect("Jarvis 1", "Jarvis", &[off]).is_none());
        assert!(detect("Jarvis 1", " ", &[mode("1")]).is_none());
        assert!(detect("Jarvis", "Jarvis", &[mode("")]).is_none());
    }
}
