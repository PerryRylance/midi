import { ControllerEvent, PitchWheelEvent } from "../src";
import { NamedControllerType } from "../src/events/control/ControllerEvent";
import PitchBendRangeEventsFactory from "../src/events/factories/PitchBendRangeEventsFactory";

// NB: `amount` is quantised to 14 bits, so an arbitrary amount is only stored to within half a
// raw step. The coarser side is above centre (0x1FFF steps), one whole step is used as tolerance.
// Semitone comparisons derived from it need that tolerance scaled by the range.
const AMOUNT_STEP = 1 / 0x1FFF;

test("Can set wheel amount in constructor", () => {

    const expected = 0.5;
    const event = new PitchWheelEvent(0, 0, expected);
    const actual = event.amount;

    expect(Math.abs(actual - expected)).toBeLessThanOrEqual(AMOUNT_STEP);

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


test("Semitones getter returns zero for centered wheel", () => {

    const range = 2;
    const event = new PitchWheelEvent(0, 0);

    expect(event.semitones(range)).toBe(0);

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
    const delta = AMOUNT_STEP * range;
    const event = new PitchWheelEvent(0, 0);

    const returned = event.semitones(range, 1);

    expect(returned).toBe(event);
    expect(Math.abs((event.amount as number) - 0.5)).toBeLessThanOrEqual(delta);
    expect(Math.abs((event.semitones(range) as number) - 1)).toBeLessThanOrEqual(delta);

});

test("Semitones setter round trips at range boundaries", () => {

    const range = 24;
    const delta = AMOUNT_STEP * range;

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

test("Wheel amount scales raw value as expected", () => {

    const cases: [number, number][] = [
        [0x0000, -1],
        [0x1000, -0.5],
        [0x1FFF, -1 / 0x2000],
        [0x2000, 0],
        [0x2001, 1 / 0x1FFF],
        [0x3FFF, 1]
    ];

    for(const [value, expected] of cases)
    {
        const event = new PitchWheelEvent();
        event.value = value;

        expect(Number(event.amount)).toBeCloseTo(expected, 10);
    }

});

test("Wheel amount is written as expected raw value", () => {

    const cases: [number, number][] = [
        [-1, 0x0000],
        [-0.5, 0x1000],
        [-1 / 0x2000, 0x1FFF],
        [0, 0x2000],
        [1 / 0x1FFF, 0x2001],
        [1, 0x3FFF]
    ];

    for(const [amount, expected] of cases)
    {
        const event = new PitchWheelEvent();
        event.amount = amount;

        expect(Number(event.value)).toBe(expected);
    }

});

test("Wheel amount round trips for every raw value", () => {

    let previous = -Infinity;

    for(let value = 0x0000; value <= 0x3FFF; value++)
    {
        const source = new PitchWheelEvent();
        source.value = value;

        const amount = Number(source.amount);

        // NB: Strictly increasing, with sign matching the side of centre
        expect(amount).toBeGreaterThan(previous);
        expect(Math.sign(amount)).toBe(Math.sign(value - 0x2000));

        const target = new PitchWheelEvent();
        target.amount = amount;

        expect(Number(target.value)).toBe(value);

        previous = amount;
    }

});
