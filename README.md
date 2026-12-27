# ts-async-builder

`ts-async-builder` creates type-safe builders for JavaScript and TypeScript classes and interface-shaped objects. It supports constructor arguments and post-construction property assignment, and builders are thenable so they can be awaited directly.

## Installation

```sh
npm install ts-async-builder
```

## Usage

```ts
import { byDataClass } from "ts-async-builder";

class User {
  readonly id: string;
  readonly name: string;
  readonly isActive: boolean;
  lastUpdated = new Date();

  constructor(id = "", name = "", isActive = false) {
    this.id = id;
    this.name = name;
    this.isActive = isActive;
  }
}

const UserBuilder = byDataClass(User, "_id", "_name", "_isActive");
```

Pass constructor argument names to `byDataClass` when the builder should call the class constructor with values. These names become the builder methods:

```ts
const user = await UserBuilder()
  ._id("1")
  ._name("nodejs")
  ._isActive(true);

console.log(user.id); // "1"
```

To set properties after construction, use property names instead:

```ts
const lastUpdated = new Date();

const user = await UserBuilder()
  .id("1")
  .name("nodejs")
  .isActive(true)
  .lastUpdated(lastUpdated);
```

Property setters take values of the corresponding instance property type and are reflected onto the created instance. Constructor setter names are mapped by the names passed as the remaining arguments to `byDataClass`.

### Building from an interface

Use `byInterface` when you have a TypeScript interface rather than a class. It creates a plain object and sets the interface properties:

```ts
import { byInterface } from "ts-async-builder";

interface UserData {
  id: string;
  name: string;
  isActive: boolean;
}

const UserBuilder = byInterface<UserData>();
const user = await UserBuilder()
  .id("1")
  .name("nodejs")
  .isActive(true);
```

## API

### `byDataClass(Constructable, ...constructorArgumentNames)`

- `Constructable`: the class or other constructable to instantiate.
- `constructorArgumentNames`: ordered names exposed as builder methods for constructor arguments.

Calling the returned factory creates a new builder. The builder can be awaited or passed to APIs that consume `PromiseLike` values.

### `byInterface<T>()`

Creates a builder for a plain object matching the supplied TypeScript interface. Set properties by their interface names, then await the builder to receive the resulting object.
