# ascii-cli

Interactive ASCII text art generator with font previews. Built with Bun and figlet.js.

## Features

- **Interactive font preview** - See multiple font options at once and choose the best one
- **fzf TUI mode** - Arrow keys to preview fonts, Enter to generate and copy
- **326 fonts** - Access to the full FIGlet font library
- **Clipboard integration** - Automatically copies generated ASCII to clipboard

## Installation

### Prerequisites

- [Bun](https://bun.sh/) runtime
- [fzf](https://github.com/junegunn/fzf) (for interactive mode)

### Install

```bash
# Clone the repository
git clone https://github.com/jasperhall/ascii-cli.git
cd ascii-cli

# Install dependencies
bun install
```

### Link globally

```bash
bun link
```

## Usage

### Basic usage

```bash
ascii "HELLO"
```

### Show font options

```bash
ascii "HELLO" --options
```

### Select a specific font

```bash
ascii "HELLO" --font Digital
```

### Interactive fzf mode (recommended)

```bash
ascii "HELLO" --interactive
```

- Arrow keys to preview fonts
- Enter to generate and copy to clipboard
- Ctrl+C to copy font name only

### List all fonts

```bash
ascii --fonts
```

### Show all 326 fonts

```bash
ascii "HELLO" --all
```

## Options

| Option | Description |
|--------|-------------|
| `--font <name>` | Generate with specific font |
| `--options` | Show 10 recommended font options |
| `--all` | Show all 326 font options |
| `--interactive` | Interactive fzf picker |
| `--fonts` | List all available font names |
| `--help` | Show help message |

## Recommended Fonts

1. **Standard** - Classic FIGlet
2. **Ghost** - Spooky/ethereal
3. **Big** - Large block letters
4. **Slant** - Italicized style
5. **Doom** - Heavy block
6. **Mini** - Small compact
7. **Script** - Cursive-like
8. **Rectangles** - Angular blocks
9. **Bubble** - Rounded letters
10. **Digital** - LED/terminal style

## Requirements

- macOS or Linux
- Bun runtime
- fzf (optional, for interactive mode)

## License

MIT License - see [LICENSE](LICENSE) for details.
