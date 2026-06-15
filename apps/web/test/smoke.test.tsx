import { describe, test, expect, afterEach } from "bun:test";
import { render, screen, cleanup } from "@testing-library/react";

afterEach(cleanup);

function Hello({ name }: { name: string }) {
  return <h1>Hello {name}</h1>;
}

describe("component-test harness", () => {
  test("renders a React component into happy-dom", () => {
    render(<Hello name="Recurr" />);
    expect(screen.getByText("Hello Recurr")).toBeDefined();
  });
});
