import Stream from "./Stream";

// NB: The buffer starts at this size and grows by this much each time it fills. 64 KiB holds
// most MIDI files outright, and keeps the copying negligible for files of several megabytes.
const CHUNK_SIZE = 64 * 1024;

export default class WriteStream extends Stream
{
	private buffer: Uint8Array;
	private length: number = 0;

	constructor()
	{
		super();

		this.buffer = new Uint8Array(CHUNK_SIZE);
	}

	// NB: Makes room for a write of the given number of bytes at the current position, growing
	// the backing buffer by a fixed chunk when it is full.
	private reserve(bytes: number)
	{
		const end = this.position + bytes;

		if(end > this.buffer.length)
		{
			const grown = new Uint8Array(Math.max(end, this.buffer.length + CHUNK_SIZE));

			grown.set(this.buffer.subarray(0, this.length));

			this.buffer = grown;
		}

		if(end > this.length)
			this.length = end;
	}

	writeByte(value: number)
	{
		this.reserve(1);

		// NB: Number(value) rather than a bare assignment - value may be a callable/coercible
		// accessor (e.g. event.channel) rather than a true number primitive, so we coerce
		// explicitly at this choke point.
		this.buffer[this.position] = Number(value);
		this.position++;
	}

	writeSignedByte(value: number)
	{
		if(value < -128 || value > 127)
			throw new RangeError("Signed byte out of range");

		const normalized = Number(value);

		this.reserve(1);

		this.buffer[this.position] = normalized < 0 ? 0xFF + normalized : normalized;
		this.position++;
	}

	writeShort(value: number)
	{
		this.reserve(2);

		this.buffer[this.position] = (value & 0xFF00) >> 8;
		this.buffer[this.position + 1] = (value & 0xFF);
		this.position += 2;
	}

	writeUint(value: number)
	{
		this.reserve(4);

		this.buffer[this.position] = (value & 0xFF000000) >> 24;
		this.buffer[this.position + 1] = (value & 0xFF0000) >> 16;
		this.buffer[this.position + 2] = (value & 0xFF00) >> 8;
		this.buffer[this.position + 3] = (value & 0xFF);
		this.position += 4;
	}

	writeVLV(value: number)
	{
		let buffer = value & 0x7F;

		while ((value >>= 7) > 0) {
			buffer <<= 8;
			buffer |= 0x80;
			buffer += (value & 0x7F);
		}

		while (1) {
			this.writeByte(buffer);

			if (buffer & 0x80)
				buffer >>= 8;
			else
				break;
		}
	}

	seekTo(position: number): void
	{
		if(!Number.isInteger(position))
			throw new TypeError("Position must be an integer");

		if(position < 0 || position > this.length)
			throw new RangeError("Cannot seek to 0x" + position.toString(16));
		
		this.position = position;
	}

	toArrayBuffer(): ArrayBuffer
	{
		// NB: Copies, so the result is exactly the written length and independent of this stream
		const buffer = new ArrayBuffer(this.length);

		new Uint8Array(buffer).set(this.buffer.subarray(0, this.length));

		return buffer;
	}

	toDataUrl(): string
	{
		const buffer = this.toArrayBuffer();
		const bytes = new Uint8Array(buffer);
		const length = bytes.byteLength;

		let binary = "";

		for(let i = 0; i < length; i++)
			binary += String.fromCharCode(bytes[i]);
		
		const b64 = btoa(binary);

		return `data:audio/midi;base64,${b64}`;
	}

	/**
	 * @deprecated Use toDataUrl
	 */
	toDataURL(): string
	{
		return this.toDataUrl();
	}
}
