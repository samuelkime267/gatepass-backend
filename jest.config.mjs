/** @type {import('jest').Config} */
export default {
  testEnvironment: "node",
  roots: ["<rootDir>/tests"],
  testMatch: ["**/*.test.ts"],
  extensionsToTreatAsEsm: [".ts"],
  moduleNameMapper: {
    "^@/(.*)$": "<rootDir>/src/$1",
  },
  transform: {
    "^.+\\.ts$": [
      "@swc/jest",
      {
        jsc: {
          parser: { syntax: "typescript" },
          target: "es2022",
        },
        module: { type: "es6" },
      },
    ],
  },
  collectCoverageFrom: ["src/**/*.ts", "!src/prisma/**", "!src/scripts/**", "!src/server.ts"],
  coverageThreshold: {
    global: {
      lines: 20,
      statements: 20,
      functions: 20,
      branches: 10,
    },
  },
  clearMocks: true,
};
