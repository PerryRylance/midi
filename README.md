# @perry-rylance/midi
TypeScript library for parsing, building, serializing and debugging MIDI.

There are many JS / TS MIDI parsers online, this library is unique in that not only parses MIDI, it also allows you to construct MIDI from scratch, or alter existing MIDI, in a type-safe and strict fashion. This library will let you programatically build MIDI files and guide you along the way without allowing you to write invalid data. Almost no knowledge of the MIDI spec is required, simply install and start using the library.

## Examples
- The [Microtonal cyclic polyrhythm generator](https://github.com/PerryRylance/microtonal-cyclic-polyrhythm-generator) demonstrates generating MIDI and extending this libraries modules.

## Usage

### Reading MIDI data
- Get your data into an `ArrayBuffer`
- Instantiate a `new ReadStream` with your `ArrayBuffer`
- Instantiate a `new File`
- Call `readBytes` passing in your `ReadStream`

### Creating MIDI data
- Instantiate a `new File`
- Instantiate a `new Track` and push it to your files `tracks`
- Instantiate any subclasses of `Event` you need, eg `NoteOnEvent`
- Push your events to the tracks `events`

For more advanced usage, see the fluent documentation below.

### Writing MIDI data
- You'll need a `File` either read in or created from scratch as described above
- Instantiate a `new WriteStream`
- Call `writeBytes` on your `File` passing in your `WriteStream`
- You can use `toArrayBuffer` from the `WriteStream` then do whatever you need
- `toDataUrl` is also provided for convenience

#### Automatic end of track handling
Most MIDI players and parsers expect each track to end with an "end of track" event.

By default, when writing, `File` will call `fixEndOfTrack` on each track before writing. This strips out any existing `EndOfTrackEvent`s and adds one on the end, preserving delta.

If you need to disable this behaviour, you can pass `{ autoEndOfTrackEvents: false }` to `writeBytes`.

## Version overview

### 1.3.*
A bug was discovered in `assertUnsignedAndBelow` where this would not throw on values equal to the threshold. In other words, the name reads as being exclusive, but the check was inclusive.

This is fixed in 1.3.0 and internally we now call `assertUnsignedAndEqualOrBelow`. This should not effect projects consuming the public parts of the API, but may break projects that extend this libraries classes, or call the protected assertions themselves.

Projects that break should either call `assertUnsignedAndEqualOrBelow` instead, or, change their expectations.

### 1.2.*
A new fluent API has been added to allow easier composition with less boilerplate. Full compatibility with earlier versions is maintained.

```typescript
new File()
    .tracks([
        new Track()
            .events([
                new TrackNameEvent()
                    .text("Bass"),
                new ProgramChangeEvent()
                    .program(ProgramType.SLAP_BASS_1),
                new NoteOnEvent()
                    .key(48),
                new NoteOffEvent()
                    .delta(960)
                    .key(48)
            ])
    ])
    .toArrayBuffer();
```

If you need to inspect an item using your stepping debugger you can use `probe()`:

```typescript
new File()
    .tracks([
        new Track()
            .events([
                new TrackNameEvent().text("Inspect me")
            ])
            .probe()
    ]);
```

You can also call `probe()` conditionally:

```typescript
new File()
    .tracks([
        "Lead",
        "Bass",
        "Percussion"
    ].map(name => new Track()
        .events([
            new TrackNameEvent().text(name)
        ])
        .probe(name == "Lead")
    ));
```

See `Fluent.test.ts` for very basic examples.

### 1.1.*
This library was originally conceived to work purely with files and not with real-time streams. 1.1.0 introduces some changes that make working with real-time streams easier. MIDI delta time is a concept that relates strictly to files with tracks, as opposed to real-time streams do not use delta time on events at all - we simply need to send events down the stream and timing is left entirely up to the device sending.

With that in mind, 1.1.0 introduces some changes to the internal implementation of how streams read and write events. Delta time is now read and written by the track, during read operations this is then passed down to the event factory. This means that we can now work with pure events in the context of a stream without having to worry about workarounds to remove delta time.

This should not break any projects that use this library, but may break projects that extend our classes or depend on the implementation handling delta time at an event level.

### 1.0.*
Initial release.

## Development
Clone this repository and run `npm install`.

Run `npm run dev` during development to see TypeScript errors.

## Testing
Run `npm run test` to run the entire test suite.

To run individual tests, run `npm run test -- -i ./tests/FileLibrary.test.ts -t "Reads tests\\files\\test-illegal-message-fe.mid"` replacing the argument for `-t` with the name of the test you wish to run.

## Credits
- With thanks to [Recording Blogs](https://www.recordingblogs.com/wiki/musical-instrument-digital-interface-midi), [Teragon Audio](http://midi.teragonaudio.com/tech/midispec/run.htm) and [Mido](https://mido.readthedocs.io/en/latest/meta_message_types.html) for insight into the MIDI spec.
- With thanks to [jazz-soft](https://github.com/jazz-soft/test-midi-files) for the test files.
