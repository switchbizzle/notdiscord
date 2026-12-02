//! The emoji picker's table, written out at build time from the `emojis`
//! crate. Depending on the crate directly put all of its data in the wasm —
//! every skin tone, a perfect-hash map, every alias — and the web app grew
//! by a megabyte after optimisation. This keeps only what the picker shows:
//! one row per emoji, default skin tone, Unicode 15.0 and older (what
//! current Android, iOS and Windows all draw; newer ones are empty boxes on a
//! desktop that hasn't caught up).

use std::fmt::Write;

fn main() {
    let mut out = String::from(
        "/// (emoji, group index in EMOJI_GROUPS order, CLDR name, shortcode)\n\
         pub const EMOJI_TABLE: &[(&str, u8, &str, &str)] = &[\n",
    );
    for e in emojis::iter() {
        if e.unicode_version() > emojis::UnicodeVersion::new(15, 0) {
            continue;
        }
        // Debug formatting of a str is a valid Rust string literal.
        writeln!(
            out,
            "    ({:?}, {}, {:?}, {:?}),",
            e.as_str(),
            e.group() as u8,
            e.name(),
            e.shortcode().unwrap_or("")
        )
        .unwrap();
    }
    out.push_str("];\n");
    let dest = std::path::Path::new(&std::env::var("OUT_DIR").unwrap()).join("emoji_table.rs");
    std::fs::write(dest, out).unwrap();
    println!("cargo:rerun-if-changed=build.rs");
}
