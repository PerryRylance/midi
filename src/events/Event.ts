import ReadStream from "../streams/ReadStream";
import { StatusBytes } from "../streams/StatusBytes";
import WriteStream from "../streams/WriteStream";
import { CallableAccessor, createCallableAccessor } from "../CallableProperty";
import Probeable from "../Probeable";
import { assertIntegerBetween } from "../Assertions";

export enum EventType {
	CONTROL = 0,
	SYSEX = 0xF0,
	META = 0xFF
};

export default abstract class Event extends Probeable
{
	private _delta: number = 0;
	private _deltaAccessor?: CallableAccessor<number, this>;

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
	// returns the event for chaining. The callable is memoized per instance so it's created
	// at most once per event, not once per access.
	get delta(): CallableAccessor<number, this>
	{
		return this._deltaAccessor ??= createCallableAccessor(this, () => this._delta, value => { this.delta = value; });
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
		if(!Number.isInteger(value))
			throw new TypeError("Value must be an integer");

		if(value < 0)
			throw new RangeError("Value cannot be negative");
	}

	protected assertValidDelta(value: number): void
	{
		this.assertValidVlv(value);
	}

	protected assertValidChannel(channel: number): void
	{
		assertIntegerBetween(channel, 0, 0xF, "Channel");
	}

	protected assertUnsignedAndBelow(value: number, max: number)
	{
		assertIntegerBetween(value, 0, max);
	}

	protected assertNonZero(value: number)
	{
		if(value === 0)
			throw new RangeError("Value must be non-zero");
	}

	protected assertValidByte(value: number)
	{
		this.assertUnsignedAndBelow(value, 0xFF);
	}

	protected assertValidShort(value: number)
	{
		this.assertUnsignedAndBelow(value, 0xFFFF);
	}

	protected assertValidUint(value: number)
	{
		this.assertUnsignedAndBelow(value, 0xFFFFFFFF);
	}

	protected assertValidVlv(value: number)
	{
		this.assertUnsignedAndBelow(value, 0x0FFFFFFF);
	}
}
