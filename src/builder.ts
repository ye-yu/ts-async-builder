export type Buildable<
  Constructable extends { new(...args: any[]): any },
  ConstructorNames extends string[]> = (
    & PromiseLike<InstanceType<Constructable>>
    & ConstructorNameToBuildable<Constructable, ConstructorNames>
    & PropsToSingleArgFn<Constructable, ConstructorNames>
  )

export type BuilderFactory<
  Constructable extends { new(...args: any[]): any },
  ConstructorNames extends string[]> =
  { (): Buildable<Constructable, ConstructorNames> }

export function byDataClass<
  Constructable extends { new(...args: any[]): any },
  ConstructorArgsNames extends string[] = [],
>(clazz: Constructable, ...argNames: ConstructorArgsNames)
  : BuilderFactory<Constructable, ConstructorArgsNames> {
  const argNamesToConstructorIndex = Object.fromEntries(argNames.map((name, index) => [name, index]))

  function factory() {
    const constructorArgs: any[] = []
    const postConstruct: Record<string, any> = {}
    const unsettableProps: [string, any][] = []
    const awaitable: PromiseLike<InstanceType<Constructable>> = {
      then(resolve, reject) {
        const instance = Reflect.construct(clazz, constructorArgs)
        for (const [key, value] of Object.entries(postConstruct)) {
          const success = Reflect.set(instance, key, value)
          if (success) continue
          unsettableProps.push([key, value])
        }
        if (unsettableProps.length) {
          const formattedProps = unsettableProps.map(([key]) => key).join(', ')
          const msg = `Unable to set properties: ${formattedProps}`
          const err = new Error(msg, { cause: unsettableProps })
          if (reject) return Promise.resolve(reject(err))
          return Promise.reject(err)
        }
        const resolved = resolve!(instance)
        return Promise.resolve(resolved)
      }
    }

    const proxy = new Proxy(awaitable, {
      get(target, prop, receiver) {
        const accessed = Reflect.get(target, prop, receiver)

        // .then function
        if (accessed) return accessed

        if (typeof prop === "string") {
          const constructorArgsPosition = argNamesToConstructorIndex[prop]
          if (typeof constructorArgsPosition === "number") {
            return (value: string) => {
              constructorArgs[constructorArgsPosition] = value
              return proxy
            }
          }

          return (value: string) => {
            postConstruct[prop] = value
            return proxy
          }
        }

        return accessed
      }
    })

    return proxy
  }

  return factory as any
}

export function byInterface<T>() {
  return byDataClass<{ new(): T }>(Object as any)
}

type ConstructorNameToBuildable<
  Constructable extends { new(...args: any[]): any },
  ConstructorArgsNames extends string[]
> = Constructable extends { new(...args: infer U): any } ?
  SingleArgToBuildable<Constructable, ConstructorArgsNames, U, ConstructorArgsNames, U>
  : {}

type PropsToSingleArgFn<
  Constructable extends { new(...args: any[]): any },
  ConstructorNames extends string[]
> = {
    [P in keyof Required<InstanceType<Constructable>>]: {
      (val: InstanceType<Constructable>[P]): Buildable<Constructable, ConstructorNames>
    }
  }

type SingleArgToBuildable<
  Constructable extends { new(...args: any[]): any },
  ConstructorArgsNames extends string[],
  ConstructorArgsTypes extends unknown[],
  NextArgsNames extends string[],
  NextArgsTypes extends unknown[]

> =
  |
  NextArgsNames extends [infer First extends string, ...infer Others extends string[]] ?
  NextArgsTypes extends [infer Type, ...infer OtherTypes] ?
  (
    { [K in First]: { (val: Type): Buildable<Constructable, ConstructorArgsNames> } }
    & SingleArgToBuildable<Constructable, ConstructorArgsNames,
      ConstructorArgsTypes, Others, OtherTypes>
  ) : {}
  : {}
