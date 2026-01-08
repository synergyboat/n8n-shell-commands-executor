# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [0.1.0] - 2026-01-07

### Added
- Initial release of n8n Command Executor community node
- Generic command execution mode for free-form shell commands
- Template-based execution with 10 pre-configured templates:
  - System Information
  - List Files
  - Read File
  - Find Files
  - Process List
  - Network Ping
  - HTTP Request (curl)
  - Disk Usage
  - Execute Python Code (inline and file-based)
  - Execute Node.js Code (inline and file-based)
- Configurable timeout (1-300 seconds)
- Custom working directory support
- Environment variable injection
- Continue on error option
- Proper shell escaping for safe code execution
- Multi-line textarea for code input
- Cross-platform compatibility for Unix/Linux/macOS servers

### Security
- Self-hosted instances only (not compatible with n8n Cloud by design)
- Security warnings in UI for generic command mode
- Command timeout limits to prevent runaway processes
- Buffer size limits (10MB) to prevent memory issues
