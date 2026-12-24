module.exports = {
    preset: "ts-jest",
    testEnvironment: "node",
    moduleNameMapper: {
        "\\.css$": "<rootDir>/src/app/testing/styleStub.ts",
        "^pixi\\.js$": "<rootDir>/src/app/testing/pixiStub.ts",
        "^src/(.*)": "<rootDir>/src/$1",
        "^assets/(.*)": "<rootDir>/public/assets/$1",
        "^app/(.*)": "<rootDir>/src/app/$1",
        "^components/(.*)": "<rootDir>/src/app/components/$1",
        "^managers/(.*)": "<rootDir>/src/app/managers/$1",
        "^services/(.*)": "<rootDir>/src/app/services/$1",
        "^models/(.*)": "<rootDir>/src/app/models/$1",
        "^utils/(.*)": "<rootDir>/src/app/utils/$1",
        "^shared/(.*)": "<rootDir>/src/app/shared/$1",
    },
};
