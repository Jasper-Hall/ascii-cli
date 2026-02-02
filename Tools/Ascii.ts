#!/usr/bin/env bun
/**
 * ASCII Text Generation Tool
 *
 * Generates ASCII art text. Shows all font previews at once so the user
 * can pick one in the chat, then generates the selected font.
 *
 * Interactive mode (--interactive) uses fzf for TUI:
 * - Arrow keys to preview fonts
 * - Enter to generate & copy ASCII
 * - Ctrl+C to copy font name only
 */

import figlet from "figlet";
import { execSync } from "child_process";

// Utility to copy to clipboard
function copyToClipboard(text: string): void {
  try {
    const process = Bun.spawn(["pbcopy"], {
      stdin: "pipe",
    });
    process.stdin.write(text);
    process.stdin.end();
    process.stdin.close();
    console.log("\n✓ Copied to clipboard!");
  } catch {
    console.log("\n⚠ Could not copy to clipboard");
  }
}

// Copy just the font name
function copyFontName(font: string): void {
  try {
    execSync(`echo -n "${font}" | pbcopy`);
    console.log(`\n✓ Font name "${font}" copied!`);
  } catch {
    console.log(`\n⚠ Could not copy font name`);
  }
}

// Get list of recommended fonts for selection (diverse styles)
const RECOMMENDED_FONTS = [
  "Standard",
  "Ghost",
  "Big",
  "Slant",
  "Doom",
  "Mini",
  "Script",
  "Rectangles",
  "Bubble",
  "Digital",
];

// Generate preview for a single font
async function generatePreview(text: string, font: string): Promise<string> {
  return new Promise((resolve) => {
    figlet.text(text, { font }, (err, data) => {
      if (err) {
        resolve(`[Error with font ${font}]`);
      } else {
        resolve(data || "");
      }
    });
  });
}

// Get all available fonts
async function getAllFonts(): Promise<string[]> {
  return new Promise((resolve) => {
    figlet.fonts((err, fonts) => {
      if (err) {
        resolve(RECOMMENDED_FONTS);
      } else {
        resolve(fonts);
      }
    });
  });
}

// Generate a specific font and exit
async function generateFont(text: string, font: string): Promise<void> {
  figlet.text(text, { font }, (err, data) => {
    if (err) {
      console.error(`Error: ${err.message}`);
      return;
    }
    console.log("\n" + data + "\n");
    copyToClipboard(data);
  });
}

// Interactive mode with fzf
async function interactiveMode(text: string, allFonts = false): Promise<void> {
  const fonts = allFonts ? await getAllFonts() : RECOMMENDED_FONTS;
  const previewDir = `/tmp/ascii-previews-${process.pid}`;
  const textFile = `/tmp/ascii-text-${process.pid}.txt`;

  // Generate all previews upfront and save to temp files
  console.log(`Generating ${fonts.length} font previews...`);

  // Create temp directory
  try {
    await Bun.mkdir(previewDir, { recursive: true });
  } catch {
    // Directory might already exist, ignore
  }

  // Save text to temp file for the enter command to read
  await Bun.write(textFile, text);

  await Promise.all(
    fonts.map(async (font) => {
      const preview = await generatePreview(text, font);
      // Safer filename - replace all non-alphanumeric
      const safeFontName = font.replace(/[^a-zA-Z0-9]/g, "_");
      await Bun.write(`${previewDir}/${safeFontName}.txt`, preview);
    })
  );

  // Create fzf input
  const fzfInput = fonts.map((font) => font).join("\n");

  // Build preview command that handles special chars - use double escaping for fzf
  const previewCmd = `bash -c 'f=$(echo "$1" | sed "s/[^a-zA-Z0-9]/_/g"); cat "${previewDir}/$f.txt"' _ {}`;

  // fzf with preview from temp files - read text from file on enter
  const enterCmd = `bash -c 't=$(cat "${textFile}"); bun run  Tools/Ascii.ts "$t" --font "$1"' _ {}`;

  const fzf = Bun.spawn(
    [
      "fzf",
      "--header", `Select a font for "${text}" | Enter: generate+copy | Ctrl+C: copy font name`,
      "--height", "100%",
      "--preview-window", "right:60%,border-left,wrap",
      "--preview", previewCmd,
      "--bind", `enter:execute-silent(${enterCmd})+abort`,
      "--bind", "ctrl-c:execute-silent(echo -n {} | pbcopy)+abort",
      "--layout", "reverse",
    ],
    {
      stdin: "pipe",
      stdout: "pipe",
      stderr: "pipe",
    }
  );

  fzf.stdin.write(fzfInput);
  fzf.stdin.end();

  const output = await new Response(fzf.stdout).text();
  fzf.stdin.close();

  // Clean up temp files using rm
  try {
    execSync(`rm -rf "${previewDir}" "${textFile}"`);
  } catch {
    // Ignore cleanup errors
  }

  if (output.trim()) {
    const selectedFont = output.trim();
    console.log(`\nSelected: ${selectedFont}\n`);
    await generateFont(text, selectedFont);
  }
}

// Show all font options (non-interactive)
async function showAllOptions(text: string): Promise<void> {
  console.log("\n" + "═".repeat(60));
  console.log(`ASCII OPTIONS FOR: "${text}"`);
  console.log("═".repeat(60) + "\n");

  const previews = await Promise.all(
    RECOMMENDED_FONTS.map(async (font) => {
      const preview = await generatePreview(text, font);
      return { font, preview };
    })
  );

  // Show compact options
  previews.forEach(({ font, preview }, index) => {
    console.log(`[${index + 1}] ${font}`);
    console.log(preview);
    console.log(`─`.repeat(40) + "\n");
  });

  console.log("═".repeat(60));
  console.log("TO USE: Reply with the font number (1-10) or name");
  console.log("═".repeat(60) + "\n");
}

// Show ALL font options (326 fonts)
async function showAllFonts(text: string): Promise<void> {
  const allFonts = await getAllFonts();

  console.log("\n" + "═".repeat(60));
  console.log(`ALL ${allFonts.length} FONTS FOR: "${text}"`);
  console.log("═".repeat(60) + "\n");

  // Generate previews in batches to avoid overwhelming
  const batchSize = 20;
  for (let i = 0; i < allFonts.length; i += batchSize) {
    const batch = allFonts.slice(i, i + batchSize);
    const previews = await Promise.all(
      batch.map(async (font) => {
        const preview = await generatePreview(text, font);
        return { font, preview };
      })
    );

    previews.forEach(({ font, preview }, idx) => {
      const globalIndex = i + idx + 1;
      console.log(`[${globalIndex}] ${font}`);
      console.log(preview);
      console.log(`─`.repeat(40) + "\n");
    });
  }

  console.log("═".repeat(60));
  console.log(`TO USE: Reply with the font number (1-${allFonts.length}) or name`);
  console.log("═".repeat(60) + "\n");
}

// Main function
async function main() {
  const args = process.argv.slice(2);

  // Handle --fonts flag
  if (args.includes("--fonts")) {
    const fonts = await getAllFonts();
    console.log("\nAvailable fonts:\n");
    fonts.forEach((font, i) => {
      process.stdout.write(font + (i % 5 === 4 ? "\n" : ", "));
    });
    console.log("\n");
    return;
  }

  // Handle --help
  if (args.includes("--help") || args.includes("-h")) {
    console.log(`
ASCII Text Generation Tool

Usage: bun run Tools/Ascii.ts <text> [options]

Arguments:
  <text>              Text to convert to ASCII art

Options:
  --font <name>       Generate with specific font
  --options           Show 10 recommended font options
  --all               Show all 326 font options
  --interactive       Interactive fzf picker (Enter: generate+copy, Ctrl+C: copy font name)
  --fonts             List all available fonts
  --layout <type>     Horizontal layout (default, full, fitted, controlled-smushing, universal-smushing)
  --vertical <type>   Vertical layout (same options)
  --width <n>         Max output width
  --help, -h          Show this help message

Workflow:
  1. Run: bun run Tools/Ascii.ts "HELLO" --options
  2. User sees all 10 font previews
  3. User picks a font by number/name
  4. Run: bun run Tools/Ascii.ts "HELLO" --font Digital

  Or use interactive mode:
  1. Run: bun run Tools/Ascii.ts "HELLO" --interactive
  2. Arrow keys to preview, Enter to generate+copy, Ctrl+C to copy font name

Examples:
  bun run Tools/Ascii.ts "HELLO" --options     # Show 10 recommended options
  bun run Tools/Ascii.ts "HELLO" --interactive # fzf TUI with live previews
  bun run Tools/Ascii.ts "HELLO" --all         # Show all 326 fonts
  bun run Tools/Ascii.ts "HELLO" --font Digital  # Generate with Digital
  bun run Tools/Ascii.ts --fonts                # List all font names
`);
    return;
  }

  // Find the text argument (first non-flag argument)
  const textArg = args.find((arg) => !arg.startsWith("--")) || "ASCII";

  // Check for --interactive flag (fzf TUI mode)
  if (args.includes("--interactive")) {
    const useAll = args.includes("--all");
    await interactiveMode(textArg, useAll);
    return;
  }

  // Check for --options flag (show all font previews)
  if (args.includes("--options")) {
    await showAllOptions(textArg);
    return;
  }

  // Check for --all flag (show all 326 fonts)
  if (args.includes("--all")) {
    await showAllFonts(textArg);
    return;
  }

  // Check for explicit font flag
  const fontIndex = args.indexOf("--font");
  if (fontIndex !== -1 && args[fontIndex + 1]) {
    await generateFont(textArg, args[fontIndex + 1]);
    return;
  }

  // Default: show all options for user to pick
  await showAllOptions(textArg);
}

main();
