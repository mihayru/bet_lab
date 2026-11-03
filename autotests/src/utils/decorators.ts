import { test } from '@playwright/test';

type AsyncMethod<This, Args extends unknown[], Return> = (
  this: This,
  ...args: Args
) => Promise<Return>;

type AsyncMethodDecorator = <This, Args extends unknown[], Return>(
  target: AsyncMethod<This, Args, Return>,
  context: ClassMethodDecoratorContext<This, AsyncMethod<This, Args, Return>>,
) => AsyncMethod<This, Args, Return>;

function formatArgument(value: unknown): string {
  if (typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean') {
    return String(value);
  }
  return JSON.stringify(value) ?? 'undefined';
}

function formatTitle(template: string, args: unknown[]): string {
  return template.replace(/\{(\d+)\}/g, (match, index: string) =>
    Number(index) < args.length ? formatArgument(args[Number(index)]) : match,
  );
}

/** test.step() throws outside a running test, e.g. when clients are used from global setup. */
function isInsideTest(): boolean {
  try {
    test.info();
    return true;
  } catch {
    return false;
  }
}

function wrapInStep(prefix: string, title?: string): AsyncMethodDecorator {
  return function decorator<This, Args extends unknown[], Return>(
    target: AsyncMethod<This, Args, Return>,
    context: ClassMethodDecoratorContext<This, AsyncMethod<This, Args, Return>>,
  ): AsyncMethod<This, Args, Return> {
    return function replacement(this: This, ...args: Args): Promise<Return> {
      if (!isInsideTest()) {
        return target.call(this, ...args);
      }
      const owner = (this as { constructor: { name: string } }).constructor.name;
      const name = title ? formatTitle(title, args) : `${owner}.${String(context.name)}`;
      // box: failures point at the test line that called the method, not inside the page object.
      return test.step(`${prefix}${name}`, () => target.call(this, ...args), { box: true });
    };
  };
}

/**
 * Reports an action as a Playwright/Allure step. `{0}`, `{1}` in the title are replaced with arguments.
 * @example @step('Deposit {0} EUR') public async deposit(amount: number) {}
 */
export function step(title?: string): AsyncMethodDecorator {
  return wrapInStep('', title);
}

/** Same as @step, for `...Should...` verification methods. */
export function assertion(title?: string): AsyncMethodDecorator {
  return wrapInStep('Verify: ', title);
}
