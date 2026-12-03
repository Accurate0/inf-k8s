use console::style;
use similar::{ChangeTag, TextDiff};

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum DiffTag {
    Equal,
    Insert,
    Delete,
}

#[derive(Debug, Clone)]
pub struct DiffLine {
    pub tag: DiffTag,
    pub text: String,
}

pub struct Diff;

impl Diff {
    pub fn lines(before: &str, after: &str) -> Vec<DiffLine> {
        TextDiff::from_lines(before, after)
            .iter_all_changes()
            .map(|change| {
                let value = change.value();

                DiffLine {
                    tag: match change.tag() {
                        ChangeTag::Equal => DiffTag::Equal,
                        ChangeTag::Insert => DiffTag::Insert,
                        ChangeTag::Delete => DiffTag::Delete,
                    },
                    text: value.strip_suffix('\n').unwrap_or(value).to_owned(),
                }
            })
            .collect()
    }

    pub fn print(before: &str, after: &str) {
        for line in Self::lines(before, after) {
            let rendered = match line.tag {
                DiffTag::Delete => style(format!("  - {}", line.text)).red(),
                DiffTag::Insert => style(format!("  + {}", line.text)).green(),
                DiffTag::Equal => style(format!("    {}", line.text)).dim(),
            };

            println!("{rendered}");
        }
    }
}
