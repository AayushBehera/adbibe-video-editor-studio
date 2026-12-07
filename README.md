# Adbibe Video Editor

**AI-assisted video production. From raw footage to a finished edit.**

[Website](https://adbibe.com) · [GitHub repository](https://github.com/AayushBehera/adbibe-video-editor) · [Releases](https://github.com/AayushBehera/adbibe-video-editor/releases)

Adbibe Video Editor is a desktop video-production studio for creators, brands, and marketing teams. Start with footage and a creative brief; use AI-assisted planning and editing tools to assemble a reviewable timeline, refine the result, and export a finished video.

## Product capabilities

- **Brief-led editing:** describe the objective, audience, platform, duration, visual direction, and call to action.
- **Footage analysis:** inspect uploaded media, metadata, scenes, speech, pauses, and shot information where the relevant local tools are installed.
- **AI-assisted editing:** use a configured model provider to plan edits and operate the editing tools. Manual editing and deterministic planning remain available when AI is not configured.
- **Multi-source timelines:** select, trim, arrange, and refine segments from the project's source footage.
- **Professional editing controls:** captions, titles, audio, music, transitions, framing, color, and supported motion components.
- **Review and revision:** keep render versions, inspect quality reports, request changes, and export approved work.
- **Local-first desktop workflow:** project files and media are managed on the user's machine; model-provider requests are sent only to the provider the user configures.

## Current product status

The repository contains the desktop application, Studio interface, local editing services, agent runtime, rendering pipeline, and supporting tools. Actual AI planning depends on a configured provider and valid credentials. Video-generation models are optional provider capabilities; the standard editing pipeline assembles and renders uploaded or otherwise available media and should not be described as generative video unless that capability is actually enabled.

See [Deployment](docs/DEPLOYMENT.md) for the container workflow and configuration requirements.

Developer handoff (environment setup, Docker development, dependency inventory):
[Getting started](docs/developer-handoff/GETTING_STARTED.md) ·
[Docker setup](docs/developer-handoff/DOCKER_SETUP.md) ·
[System dependencies](docs/developer-handoff/SYSTEM_DEPENDENCIES.md) ·
[Dependency inventory](docs/developer-handoff/DEPENDENCY_INVENTORY.md)

## Installation

Adbibe release packages will be published in the [repository Releases](https://github.com/AayushBehera/adbibe-video-editor/releases) page when a release is approved. Do not install binaries from unrelated repositories.

### Desktop prerequisites

- Windows 10 or later (x64), or macOS 11 or later (Apple Silicon).
- Bun and Node.js 22+ for development.
- Rust stable and the platform-specific Tauri build prerequisites.
- Google Chrome/Chromium for browser-based composition rendering.
- FFmpeg and FFprobe for media inspection and export.
- A supported AI provider key is required for fresh AI-assisted editing; manual editing and the deterministic planner do not require one.

## Build from source

```bash
git clone https://github.com/AayushBehera/adbibe-video-editor.git
cd adbibe-video-editor
bun install
bun run build
bun run desktop:dev
```

To build a desktop bundle:

```bash
bun run desktop:build
```

## AI provider configuration

Configure a supported provider in **Settings → Models & Providers**. Credentials must be entered through the application or injected into the backend environment; never commit API keys, place them in frontend code, or expose them in build artifacts. Provider availability and supported model features depend on the configured provider and deployment.

## Privacy and security

The desktop editor is designed for local-first use. The model provider receives the prompts and media-derived information required for the requested AI operation. Keep provider credentials server-side, restrict access to any hosted Studio instance, and use private storage for customer media. The current web deployment must not be treated as a public multi-user service unless authentication, authorization, project isolation, and resource controls have been configured and tested.

