import MetaEvent, { MetaEventType } from "./MetaEvent";
import ReadStream from "../../streams/ReadStream";
import WriteStream from "../../streams/WriteStream";
import { CallableAccessor, createCallableAccessor } from "../../CallableProperty";
import { assertIntegerBetween } from "../../Assertions";


const MICROSECONDS_PER_MINUTE = 60000000.0;

export default class SetTempoEvent extends MetaEvent
{
	private mspqn: number = 120 * MICROSECONDS_PER_MINUTE;
	private _bpmAccessor?: CallableAccessor<number, this>;

	get bpm(): CallableAccessor<number, this>
	{
		return this._bpmAccessor ??= createCallableAccessor(this, () => MICROSECONDS_PER_MINUTE / this.mspqn, value => { this.bpm = value; });
	}

	set bpm(value: number)
	{
		const mspqn = Math.round(MICROSECONDS_PER_MINUTE / value);

		assertIntegerBetween(mspqn, 1, 0xFFFFFF, "Microseconds-per-quarter-note");

		this.mspqn = mspqn;
	}

	readBytes(stream: ReadStream)
	{
		this.assertByteLength(stream, stream.readByte(), 3);

		// TODO: Don't think we need & 0xFF here
		const a = stream.readByte() & 0xFF;
		const b = stream.readByte() & 0xFF;
		const c = stream.readByte() & 0xFF;
		
		this.mspqn = (a << 16) | (b << 8) | c;
	}

	writeBytes(stream: WriteStream): void
	{
		super.writeBytes(stream);

		stream.writeByte(3);

		stream.writeByte((this.mspqn >> 16) & 0xFF);
		stream.writeByte((this.mspqn >> 8) & 0xFF);
		stream.writeByte(this.mspqn & 0xFF);
	}

	protected getMetaType(): MetaEventType
	{
		return MetaEventType.SET_TEMPO;
	}
}