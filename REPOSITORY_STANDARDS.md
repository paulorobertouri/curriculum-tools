# Repository Standards

This repository must stay aligned with the **`vite-react-template` frontend profile**.

## 1) Architecture baseline

- Use **Adapter Architecture** with feature-first modules.
- Keep route/UI entrypoints thin and isolate feature behavior.
- Keep shared abstractions in `shared/`.

### Target structure

```text
frontend/
  src/
    shared/
    features/
      <feature-name>/
        domain/
        application/
        infrastructure/
        ui/
tests/
  e2e/
  integration/
```

## 2) Script and Make contract

- Required targets:
  `install build run test test-unit test-e2e lint format clean`
- Optional:
  `e2e-evidence`, `build-pages`, `publish`

Scripts in `scripts/` should include:
`install.* build.* run.* test.* e2e.* lint.* format.* clean.*`

## 3) Production baseline

- Strong validation at upload/analysis boundaries.
- Clear state management for async operations.
- Deterministic tests and quality gates for releases.

## 4) Migration policy

1. Move modules to `features/<feature-name>/`.
2. Keep generic utilities/UI in `shared/`.
3. Keep behavior stable while standardizing architecture.

## 5) CI enforcement

- Keep `scripts/validate-contract.sh` and `.github/workflows/contract.yml` aligned with this contract.
