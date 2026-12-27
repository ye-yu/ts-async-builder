import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { byDataClass, byInterface } from '../src/builder.ts';

describe('byDataClass', () => {
  type DataProperties<T> = {
    [K in keyof T as T[K] extends (...args: any[]) => any ? never : K]: T[K];
  };

  const calledByConstructor: DataProperties<Partial<User>>[] = []

  class User {
    readonly id: string;
    readonly name: string;
    readonly isActive: boolean;
    lastUpdated = new Date()

    constructor()
    constructor(id: string, name: string, isActive: boolean)
    constructor(id?: string, name?: string, isActive?: boolean) {
      calledByConstructor.push({ id, name, isActive })
      this.id = id ?? ""
      this.name = name ?? ""
      this.isActive = isActive ?? false
    }
  }

  const UserBuilder = byDataClass(User, "_id", "_name", "_isActive")


  it("should build by constructor", async () => {
    const user = await UserBuilder()._id("1")._name("nodejs")._isActive(true)
    const lastCalledByConstructor = calledByConstructor.at(-1)

    assert.deepEqual(user.id, "1")
    assert.deepEqual(user.name, "nodejs")
    assert.ok(user.isActive)
    assert.ok(user.lastUpdated)
    assert.deepEqual(user.id, lastCalledByConstructor?.id)
    assert.deepEqual(user.name, lastCalledByConstructor?.name)
    assert.deepEqual(user.isActive, lastCalledByConstructor?.isActive)
  })

  it("should build by builder", async () => {
    const lastUpdated = new Date()
    const user = await UserBuilder()
      .id("1")
      .name("nodejs")
      .isActive(true)
      .lastUpdated(lastUpdated)

    assert.deepEqual(user.id, "1")
    assert.deepEqual(user.name, "nodejs")
    assert.ok(user.isActive)
    assert.deepEqual(user.lastUpdated, lastUpdated)

    const lastCalledByConstructor = calledByConstructor.at(-1)
    assert.deepEqual(lastCalledByConstructor?.id, undefined)
    assert.deepEqual(lastCalledByConstructor?.name, undefined)
    assert.deepEqual(lastCalledByConstructor?.isActive, undefined)
  })

  it("should reject when a property cannot be set", async () => {
    class ReadOnlyValue {
      get value() {
        return "initial"
      }
    }

    const ReadOnlyValueBuilder = byDataClass(ReadOnlyValue)

    await assert.rejects(
      async () => await ReadOnlyValueBuilder().value("changed"),
      { message: "Unable to set properties: value" }
    )
  })
})

describe('byInterface', () => {
  interface UserData {
    id: string;
    name: string;
    isActive: boolean;
  }

  it("should build an object from interface properties", async () => {
    const UserBuilder = byInterface<UserData>()
    const user = await UserBuilder()
      .id("1")
      .name("nodejs")
      .isActive(true)

    assert.deepEqual(user, {
      id: "1",
      name: "nodejs",
      isActive: true
    })
  })
})