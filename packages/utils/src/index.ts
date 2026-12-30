/**
 * Use in the `default` branch of a `switch` over a union type.
 * If a new member is added but not handled, the call stops compiling.
 */
export function assertNever(value: never): never {
  throw new Error(`Unhandled case: ${JSON.stringify(value)}`);
}
