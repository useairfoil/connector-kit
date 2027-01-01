import { expect, it } from "@effect/vitest";
import {
  Dictionary,
  Int32,
  Message,
  MessageReader,
  Table,
  tableFromArrays,
  tableToIPC,
  Utf8,
  vectorFromArray,
} from "apache-arrow";
import { Effect, Stream } from "effect";

import { decodeFlightDataStream } from "../src/arrow-utils";
import { FlightData, FlightDataEncoder, FlightDescriptor } from "../src/index";

it.effect("closes the Flight source when the consumer stops early", () =>
  Effect.gen(function* () {
    const table = tableFromArrays({ id: [1, 2] });
    let closed = false;
    async function* source() {
      try {
        yield FlightDataEncoder.encodeSchema(table.schema, {
          flightDescriptor: FlightDescriptor.create(),
        });
        for (let i = 0; i < 2; i++) {
          yield* FlightDataEncoder.encodeBatch(table.batches[0]);
        }
      } finally {
        closed = true;
      }
    }

    const batches = yield* Stream.fromAsyncIterable(
      decodeFlightDataStream(source(), { expectedSchema: table.schema }),
      (cause) => cause,
    ).pipe(Stream.take(1), Stream.runCollect);

    expect(batches).toHaveLength(1);
    expect(batches[0].batch.getChild("id")?.toArray()).toEqual(new Float64Array([1, 2]));
    expect(closed).toBe(true);
  }),
);

it.effect("decodes dictionary columns from unaligned buffers", () =>
  Effect.gen(function* () {
    const values = ["a", "bb", "a"];
    const table = new Table({
      name: vectorFromArray(values, new Dictionary(new Utf8(), new Int32())),
    });
    // gRPC gives a body at any offset. One byte in is never aligned.
    const unaligned = (body: Uint8Array) => {
      const buffer = new Uint8Array(body.length + 1);
      buffer.set(body, 1);
      return buffer.subarray(1);
    };
    async function* source() {
      const reader = new MessageReader(tableToIPC(table, "stream"));
      for (const message of reader) {
        yield FlightData.create({
          dataHeader: Message.encode(message),
          dataBody: unaligned(reader.readMessageBody(message.bodyLength)),
        });
      }
    }

    const batches = yield* Stream.fromAsyncIterable(
      decodeFlightDataStream(source(), { expectedSchema: table.schema }),
      (cause) => cause,
    ).pipe(Stream.runCollect);

    expect(batches.flatMap(({ batch }) => [...(batch.getChild("name") ?? [])])).toEqual(values);
  }),
);
