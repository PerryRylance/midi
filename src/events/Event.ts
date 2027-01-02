import ReadStream from "../streams/ReadStream";
import { StatusBytes } from "../streams/StatusBytes";
import WriteStream from "../streams/WriteStream";
import { CallableAccessor, createCallableAccessor } from "../CallableProperty";
import Probeable from "../Probeable";

export enum EventType {
	CONTROL = 0,
	SYSEX = 0xF0,
	META = 0xFF
};

export default abstract class Event extends Probeable
{
	private _delta: number = 0;

	constructor(delta: number = 0)
	{
		super();

		this.delta = delta;
	}

	abstract readBytes(stream: ReadStream): void;
	protected abstract writeType(stream: WriteStream, status?: StatusBytes): void;

	// NB: delta remains a real get/set accessor for compatibility (plain reads coerce via
	// valueOf/Symbol.toPrimitive, e.g. in arithmetic; `event.delta = x` still works exactly
	// as before via the setter below). It's also callable - event.delta(321) sets delta and
	// returns the event for chaining. The callable is created on each access and deliberately
	// not stored on the event: keeping one per accessor costs roughly 320 bytes each for the
	// life of the event, which dominates memory on large tracks, whereas a fresh one is
	// short-lived and cheap.
	get delta(): CallableAccessor<number, this>
	{
		return createCallableAccessor(this, () => this._delta, value => { this.delta = value; });
	}

	set delta(value: number)
	{
		this.assertValidDelta(value);

		this._delta = value;
	}
	
	writeBytes(stream: WriteStream, status?: StatusBytes): void
	{
		// NB: Delta is stored on events but written by tracks. This allows events to be sent in real time (real time devices do not support delta)

		this.writeType(stream, status);
	}

	// abstract toString(): string;

	protected assertPositiveInteger(value: number): void
	{
		if(value < 0)
			throw new RangeError("Value cannot be negative");
		
		if(!Number.isInteger(value))
			throw new TypeError("Value must be an integer");
	}

	protected assertValidDelta(value: number): void
	{
		this.assertValidVlv(value);
	}

	protected assertValidChannel(channel: number): void
	{
		this.assertUnsignedAndEqualOrBelow(channel, 0xF);
	}

	protected assertUnsignedAndBelow(value: number, max: number)
	{
		this.assertPositiveInteger(value);

		if(value >= max)
			throw new RangeError("Value too large");
	}

	protected assertUnsignedAndEqualOrBelow(value: number, max: number)
	{
		this.assertPositiveInteger(value);

		if(value > max)
			throw new RangeError("Value too large");
	}

	protected assertNonZero(value: number)
	{
		if(value === 0)
			throw new RangeError("Value must be non-zero");
	}

	protected assertValidByte(value: number)
	{
		this.assertUnsignedAndEqualOrBelow(value, 0xFF);
	}

	protected assertValidShort(value: number)
	{
		this.assertUnsignedAndEqualOrBelow(value, 0xFFFF);
	}

	protected assertValidUint(value: number)
	{
		this.assertUnsignedAndEqualOrBelow(value, 0xFFFFFFFF);
	}

	protected assertValidVlv(value: number)
	{
		this.assertUnsignedAndEqualOrBelow(value, 0x0FFFFFFF);
	}
}
