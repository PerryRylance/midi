import ReadStream from "./streams/ReadStream";
import WriteStream from "./streams/WriteStream";

import { FrameRate } from "./FrameRate";
import { assertIntegerBetween } from "./Assertions";

export enum ResolutionUnits {
	PPQ = "ppq",
	FPS = "fps"
};

export default class Resolution
{
	private value: number = 480;

	private getFrameRateFromShort(value: number): number
	{
		return (value & 0x7FFF) >> 8;
	}

	readBytes(stream: ReadStream): void
	{
		const value = stream.readShort();

		if((0x8000 & value) === 0x8000 && !(this.getFrameRateFromShort(value) in FrameRate))
			throw new RangeError("Invalid frame rate");

		this.value = value;
	}

	writeBytes(stream: WriteStream): void
	{
		stream.writeShort(this.value);
	}

	get units(): ResolutionUnits
	{
		return (0x8000 & this.value) === 0x8000 ? ResolutionUnits.FPS : ResolutionUnits.PPQ;
	}

	get ticksPerQuarterNote(): number
	{
		if(this.units !== ResolutionUnits.PPQ)
			throw new Error("Cannot get PPQ from FPS resolution");

		return this.value;
	}

	set ticksPerQuarterNote(value: number)
	{
		assertIntegerBetween(value, 1, 0x7FFF, "PPQ");

		this.value = value;
	}

	get framesPerSecond(): FrameRate
	{
		if(this.units !== ResolutionUnits.FPS)
			throw new Error("Cannot get FPS from PPQ resolution");

		return (this.value & 0x7FFF) >> 8;
	}

	set framesPerSecond(value: FrameRate)
	{
		if(this.units !== ResolutionUnits.FPS)
			throw new Error("Cannot set FPS on PPQ resolution, did you mean to use the setFps method?")
	
		this.setFps(value, this.ticksPerFrame);
	}

	get ticksPerFrame(): number
	{
		if(this.units !== ResolutionUnits.FPS)
			throw new Error("Cannot get ticks-per-frame from PPQ resolution");

		return this.value & 0xFF;
	}

	set ticksPerFrame(value: number)
	{
		if(this.units !== ResolutionUnits.FPS)
			throw new Error("Cannot set ticks-per-frame on PPQ resolution, did you mean to use the setFps method?");

		this.setFps(this.framesPerSecond, value);
	}

	setFps(framesPerSecond: FrameRate, ticksPerFrame: number): void
	{
		if(!(framesPerSecond in FrameRate))
			throw new RangeError("Invalid frame rate");

		assertIntegerBetween(ticksPerFrame, 1, 0xFF, "Ticks per frame");

		this.value = 0x8000 | (0x7F00 & (framesPerSecond << 8)) | ticksPerFrame;
	}
}