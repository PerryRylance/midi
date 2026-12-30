/**
 * Asserts that `value` is an integer within the inclusive range `[min, max]`.
 */
export function assertIntegerBetween(value: number, min: number, max: number, name: string = "Value"): void
{
	if(!Number.isInteger(value))
		throw new TypeError(`${name} must be an integer`);

	if(value < min || value > max)
		throw new RangeError(`${name} must be between ${min} and ${max}`);
}
