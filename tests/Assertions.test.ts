import { assertIntegerBetween } from "../src/Assertions";

test("Accepts integers within inclusive bounds", () => {

	expect(() => assertIntegerBetween(0, 0, 127)).not.toThrow();
	expect(() => assertIntegerBetween(127, 0, 127)).not.toThrow();
	expect(() => assertIntegerBetween(64, 0, 127)).not.toThrow();
	expect(() => assertIntegerBetween(-7, -7, 7)).not.toThrow();
	expect(() => assertIntegerBetween(7, -7, 7)).not.toThrow();

});

test("Throws RangeError when integer is below minimum or above maximum", () => {

	expect(() => assertIntegerBetween(-1, 0, 127)).toThrow(RangeError);
	expect(() => assertIntegerBetween(128, 0, 127)).toThrow(RangeError);
	expect(() => assertIntegerBetween(-8, -7, 7)).toThrow(RangeError);
	expect(() => assertIntegerBetween(8, -7, 7)).toThrow(RangeError);

});

test("Throws TypeError for non-integer, NaN, Infinity, or non-number values", () => {

	expect(() => assertIntegerBetween(1.5, 0, 127)).toThrow(TypeError);
	expect(() => assertIntegerBetween(NaN, 0, 127)).toThrow(TypeError);
	expect(() => assertIntegerBetween(Infinity, 0, 127)).toThrow(TypeError);
	expect(() => assertIntegerBetween(-Infinity, -128, 127)).toThrow(TypeError);
	expect(() => assertIntegerBetween("5" as unknown as number, 0, 127)).toThrow(TypeError);

});

test("Includes custom name in error message when provided", () => {

	expect(() => assertIntegerBetween(1.5, 0, 10, "Channel")).toThrow("Channel must be an integer");
	expect(() => assertIntegerBetween(16, 0, 15, "Channel")).toThrow("Channel must be between 0 and 15");

});
