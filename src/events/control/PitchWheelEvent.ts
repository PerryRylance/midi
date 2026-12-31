import ReadStream from "../../streams/ReadStream";
import ControlEvent, { ControlEventType } from "./ControlEvent";
import ParseError from "../../exceptions/ParseError";
import { StatusBytes } from "../../streams/StatusBytes";
import WriteStream from "../../streams/WriteStream";
import { CallableAccessor, createCallableAccessor } from "../../CallableProperty";

export default class PitchWheelEvent extends ControlEvent
{
	private _value: number = 0x2000; // NB: Value as a 14-bit number. Signed, but without any sign bit. This value is zero.
	private _valueAccessor?: CallableAccessor<number, this>;
	private _amountAccessor?: CallableAccessor<number, this>;

	constructor(delta?: number, channel?: number, amount: number = 0.0)
	{
		super(delta, channel);

		this.amount = amount;
	}

	get value(): CallableAccessor<number, this>
	{
		return this._valueAccessor ??= createCallableAccessor(this, () => this._value, value => { this.value = value; });
	}

	set value(value: number)
	{
		this._value = value;
	}

	readBytes(stream: ReadStream): void
	{
		const first		= stream.readByte();
		const second	= stream.readByte();

		if(first & 0x80)
			throw new ParseError(stream, "Expected first bit of first byte to be zero");

		this.value = ((second & 0x7F) << 7) | (first & 0x7F);
	}

	writeBytes(stream: WriteStream, status?: StatusBytes): void
	{
		super.writeBytes(stream, status);

		// NB: Internal		..012345 6789ABCD
		// NB: Serialized	.789ABCD .0123456

		const left	= (this.value & 0x7F);
		const right	= (this.value & 0x3F80) >> 7;

		stream.writeByte(left);
		stream.writeByte(right);
	}

	protected getTypeHibyte(): number
	{
		return ControlEventType.PITCH_WHEEL;
	}

	// NB: The 14-bit range is lopsided about centre (0x2000) - there are 0x2000 steps below it
	// and only 0x1FFF above, so each side is scaled by its own size to give exactly -1, 0 and +1
	get amount(): CallableAccessor<number, this>
	{
		return this._amountAccessor ??= createCallableAccessor(this, () => {

			const offset = this._value - 0x2000;

			return offset <= 0 ? offset / 0x2000 : offset / 0x1FFF;

		}, value => { this.amount = value; });
	}

	set amount(floating: number)
	{
		if(floating < -1 || floating > 1)
			throw new RangeError("Expected value within -1 to +1");
		
		this.value = 0x2000 + Math.round(floating * (floating <= 0 ? 0x2000 : 0x1FFF));
	}

	semitones(range: number, amount?: number): this | number
	{
		if(range <= 0)
			throw new RangeError("Invalid bend range");

		if(arguments.length === 1)
		{
			// NB: Pitch bend is a linear interpolation across the bend range (set via the RPN
			// Pitch Bend Sensitivity messages), not a logarithmic/exponential one - `amount` is
			// already the -1..+1 fraction of that range, so scaling by `range` gives semitones.
			return (this.amount as number) * range;
		}
		else if(arguments.length === 2)
		{
			if(amount! < -range || amount! > range)
				throw new RangeError("Semitones out of specified bend range");

			this.amount = amount! / range;

			return this;
		}

		throw new Error("Unexpected arguments");
	}


}
