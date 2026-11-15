import { ControllerEvent, PitchWheelEvent } from "../src";
import { NamedControllerType } from "../src/events/control/ControllerEvent";
import PitchBendRangeEventsFactory from "../src/events/factories/PitchBendRangeEventsFactory";

test("Can set wheel amount in constructor", () => {

    const expected = 0.5;
    const event = new PitchWheelEvent(0, 0, expected);
    const actual = event.amount;
    const delta = 0.00004;

    expect(Math.abs(actual - expected)).toBeLessThanOrEqual(delta);

});

test("Cannot set invalid wheel amount in constructor", () => {

    expect(() => new PitchWheelEvent(0, 0, 999)).toThrow(RangeError);

});

test("Bend range factory produces expected head", () => {

    const events = PitchBendRangeEventsFactory.create(0, 24);

    expect(events[0]).toBeInstanceOf(ControllerEvent);
    expect(events[0].controller).toEqualValue(NamedControllerType.REGISTERED_PARAMETER_FINE);
    expect(events[0].value).toEqualValue(0);

    expect(events[1]).toBeInstanceOf(ControllerEvent);
    expect(events[1].controller).toEqualValue(NamedControllerType.REGISTERED_PARAMETER_COARSE);
    expect(events[1].value).toEqualValue(0);

});

test("Bend range factory produces expected tail", () => {

    const events = PitchBendRangeEventsFactory.create(0, 24);

    expect(events[3]).toBeInstanceOf(ControllerEvent);
    expect(events[3].controller).toEqualValue(NamedControllerType.REGISTERED_PARAMETER_FINE);
    expect(events[3].value).toEqualValue(0x7F);

    expect(events[4]).toBeInstanceOf(ControllerEvent);
    expect(events[4].controller).toEqualValue(NamedControllerType.REGISTERED_PARAMETER_COARSE);
    expect(events[4].value).toEqualValue(0x7F);

});

test("Bend range factory produces expected coarse data entry with only semitones", () => {

    const events = PitchBendRangeEventsFactory.create(0, 24);

    expect(events).toHaveLength(5);

    const data = events[2];

    expect(data).toBeInstanceOf(ControllerEvent);
    expect(data.controller).toEqualValue(NamedControllerType.DATA_ENTRY_COARSE);
    expect(data.value).toEqualValue(24);

});

// NB: `amount` is only exactly invertible for positive values (see PitchWheelEvent.amount) -
// for zero/negative values its 14-bit encoding has a fixed bias of up to 3/0x3FFF, so
// semitone comparisons derived from it need a tolerance of that bias scaled by the range.
const AMOUNT_BIAS = 3 / 0x3FFF;

test("Semitones getter returns zero for centered wheel", () => {

    const range = 2;
    const event = new PitchWheelEvent(0, 0);

    expect(Math.abs(event.semitones(range) as number)).toBeLessThanOrEqual(AMOUNT_BIAS * range);

});

test("Semitones getter scales amount linearly by range", () => {

    const range = 12;
    const delta = 0.005;

    const up = new PitchWheelEvent(0, 0, 0.5);
    expect(Math.abs((up.semitones(range) as number) - 6)).toBeLessThanOrEqual(delta);

    const down = new PitchWheelEvent(0, 0, -0.5);
    expect(Math.abs((down.semitones(range) as number) - -6)).toBeLessThanOrEqual(delta);

    const full = new PitchWheelEvent(0, 0, 1);
    expect(Math.abs((full.semitones(range) as number) - range)).toBeLessThanOrEqual(delta);

});

test("Semitones getter throws for invalid bend range", () => {

    const event = new PitchWheelEvent(0, 0);

    expect(() => event.semitones(0)).toThrow(RangeError);
    expect(() => event.semitones(-2)).toThrow(RangeError);

});

test("Semitones setter sets amount to achieve requested bend", () => {

    const range = 2;
    const delta = 0.00004 * range;
    const event = new PitchWheelEvent(0, 0);

    const returned = event.semitones(range, 1);

    expect(returned).toBe(event);
    expect(Math.abs((event.amount as number) - 0.5)).toBeLessThanOrEqual(delta);
    expect(Math.abs((event.semitones(range) as number) - 1)).toBeLessThanOrEqual(delta);

});

test("Semitones setter round trips at range boundaries", () => {

    const range = 24;
    const delta = AMOUNT_BIAS * range;

    const up = new PitchWheelEvent(0, 0);
    up.semitones(range, range);
    expect(Math.abs((up.semitones(range) as number) - range)).toBeLessThanOrEqual(delta);

    const down = new PitchWheelEvent(0, 0);
    down.semitones(range, -range);
    expect(Math.abs((down.semitones(range) as number) - -range)).toBeLessThanOrEqual(delta);

});

test("Semitones setter throws when requested bend exceeds range", () => {

    const event = new PitchWheelEvent(0, 0);

    expect(() => event.semitones(2, 3)).toThrow(RangeError);
    expect(() => event.semitones(2, -3)).toThrow(RangeError);

});

test("Semitones throws for invalid bend range with two arguments", () => {

    const event = new PitchWheelEvent(0, 0);

    expect(() => event.semitones(0, 1)).toThrow(RangeError);

});

test("Bend range factory produces expected fine data entry with cents", () => {

    const events = PitchBendRangeEventsFactory.create(0, 2, 50);

    expect(events).toHaveLength(6);

    const coarse = events[2];
    const fine = events[3];

    expect(coarse).toBeInstanceOf(ControllerEvent);
    expect(coarse.controller).toEqualValue(NamedControllerType.DATA_ENTRY_COARSE);
    expect(coarse.value).toEqualValue(2);

    expect(fine).toBeInstanceOf(ControllerEvent);
    expect(fine.controller).toEqualValue(NamedControllerType.DATA_ENTRY_FINE);
    expect(fine.value).toEqualValue(50);

});
