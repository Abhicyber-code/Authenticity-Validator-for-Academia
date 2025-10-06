# Contributing to Bramha

We love your input! We want to make contributing to Bramha as easy and transparent as possible, whether it's:

- Reporting a bug
- Discussing the current state of the code
- Submitting a fix
- Proposing new features
- Becoming a maintainer

## Development Process

We use GitHub to host code, to track issues and feature requests, as well as accept pull requests.

### Pull Requests

1. Fork the repo and create your branch from `main`.
2. If you've added code that should be tested, add tests.
3. If you've changed APIs, update the documentation.
4. Ensure the test suite passes.
5. Make sure your code lints.
6. Issue that pull request!

### Development Setup

1. **Prerequisites**
   - Node.js 18+
   - Python 3.8+
   - Docker and Docker Compose
   - Git

2. **Installation**
   ```bash
   git clone https://github.com/your-org/bramha.git
   cd bramha
   ./scripts/demo.sh
   ```

3. **Development Workflow**
   ```bash
   # Make your changes
   git checkout -b feature/your-feature-name
   
   # Run tests
   npm test
   
   # Run linting
   npm run lint
   
   # Commit and push
   git commit -m "feat: your feature description"
   git push origin feature/your-feature-name
   ```

## Code Style

We use automated code formatting and linting:

- **Frontend**: ESLint + Prettier
- **Backend**: ESLint + Prettier
- **Python**: Black + Flake8
- **Solidity**: Solhint

Run `npm run format` to format all code.

## Testing

- Write unit tests for all new functionality
- Ensure all tests pass before submitting PR
- Aim for >80% code coverage
- Include integration tests for API endpoints

### Running Tests

```bash
# All tests
npm test

# Specific modules
npm run test:backend
npm run test:frontend
npm run test:contracts
```

## Commit Convention

We follow the [Conventional Commits](https://conventionalcommits.org/) specification:

- `feat:` New features
- `fix:` Bug fixes
- `docs:` Documentation changes
- `style:` Code style changes (formatting, etc.)
- `refactor:` Code refactoring
- `test:` Adding or updating tests
- `chore:` Maintenance tasks

## Issue Templates

When creating issues, please use our templates:

- **Bug Report**: For reporting bugs
- **Feature Request**: For suggesting new features
- **Question**: For asking questions

## Security Issues

Please do not report security vulnerabilities through public GitHub issues. Instead, email us at security@bramha.dev.

## License

By contributing, you agree that your contributions will be licensed under the MIT License.

## Recognition

Contributors will be recognized in our README and release notes. We appreciate all contributions, no matter how small!

## Questions?

Feel free to contact the maintainers if you have any questions. We're here to help!

- Email: contributors@bramha.dev
- Discord: [Bramha Community](https://discord.gg/bramha)