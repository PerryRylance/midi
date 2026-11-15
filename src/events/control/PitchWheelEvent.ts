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

	// TODO: Test this out please, do we need remapping eg for exponent
	get amount(): CallableAccessor<number, this>
	{
		return this._amountAccessor ??= createCallableAccessor(this, () => {

			if(this._value <= 0x2000)
				return -1 + 2 * ((1 + this._value) / 0x3FFF);

			return -1 + 2 * (this._value / 0x3FFF);

		}, value => { this.amount = value; });
	}

	set amount(floating: number)
	{
		if(floating < -1 || floating > 1)
			throw new RangeError("Expected value within -1 to +1");
		
		if(floating > 0)
			this.value = 0x2000 + (Math.round(floating * 0x2000) - 1);
		else
			this.value = Math.round((floating + 1) * 0x2000);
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
