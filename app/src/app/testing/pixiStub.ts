/**
 * Stands in for pixi.js under Jest (see jest.config.js): Pixi's ESM build
 * doesn't load there, and the React views only need `game/ui` constants.
 * The Pixi pages themselves are tested in a real browser (e2e/).
 */
export class Container {}
export class Graphics {}
export class Text {}
export const Ticker = { shared: { add: (): void => undefined } };
