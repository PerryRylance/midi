import { ControllerEvent, ControllerType, File, NoteOffEvent, NoteOnEvent, PitchWheelEvent, ProgramChangeEvent, TextEvent, Track } from "../src";

test("delta getter and setter remain usable for compatibility", () => {

    const event = new TextEvent();

    event.delta = 55;

    expect(event.delta).toEqualValue(55);

});

test("Calling delta sets it and returns the event for chaining", () => {

    const event = new TextEvent();

    expect(event.delta(321)).toBe(event);

    expect(event.delta).toEqualValue(321);

});

test("Calling delta with no arguments reads it back", () => {

    const event = new TextEvent();

    event.delta(88);

    expect(event.delta()).toBe(88);

});

class AssertionProbeEvent extends TextEvent
{
	below(value: number, max: number) { this.assertUnsignedAndBelow(value, max); }
	equalOrBelow(value: number, max: number) { this.assertUnsignedAndEqualOrBelow(value, max); }
}

test("assertUnsignedAndBelow is exclusive of max", () => {

    const event = new AssertionProbeEvent();

    expect(() => event.below(2, 3)).not.toThrow();
    expect(() => event.below(3, 3)).toThrow(RangeError);

});

test("assertUnsignedAndEqualOrBelow is inclusive of max", () => {

    const event = new AssertionProbeEvent();

    expect(() => event.equalOrBelow(3, 3)).not.toThrow();
    expect(() => event.equalOrBelow(4, 3)).toThrow(RangeError);

});

test("Reading and serializing events does not store anything on them", () => {

	// NB: Callable accessors must be created per access, not kept on the event. Storing them
	// costs over a kilobyte per event once read, which adds up quickly on large tracks.
	const events = [
		new ControllerEvent(1, 2, ControllerType.MODULATION_WHEEL_COARSE, 64),
		new NoteOnEvent(1, 2, 60, 100),
		new NoteOffEvent(1, 2, 60, 0),
		new PitchWheelEvent(1, 2, 0.5),
		new ProgramChangeEvent(1, 2),
		new TextEvent()
	];

	const before = events.map(event => Reflect.ownKeys(event));

	for(const event of events)
	{
		let prototype = Object.getPrototypeOf(event);

		// NB: Read every getter the event has, including inherited ones
		while(prototype && prototype !== Object.prototype)
		{
			for(const [key, descriptor] of Object.entries(Object.getOwnPropertyDescriptors(prototype)))
				if(descriptor.get)
					Number((event as unknown as Record<string, unknown>)[key]);

			prototype = Object.getPrototypeOf(prototype);
		}
	}

	new File().tracks([new Track().events(events)]).toArrayBuffer();

	expect(events.map(event => Reflect.ownKeys(event))).toEqual(before);

});
