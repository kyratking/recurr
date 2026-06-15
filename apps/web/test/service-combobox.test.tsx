import { describe, test, expect, afterEach } from "bun:test";
import { render, screen, fireEvent, cleanup } from "@testing-library/react";
import { useState } from "react";
import { ServiceCombobox } from "../src/components/service-combobox";
import type { CatalogService } from "@subtracker/catalog";

afterEach(cleanup);

function Harness() {
  const [name, setName] = useState("");
  const [picked, setPicked] = useState<CatalogService | null>(null);
  return (
    <div>
      <ServiceCombobox
        value={name}
        onChange={setName}
        onSelectService={(svc) => {
          setPicked(svc);
          setName(svc.name);
        }}
      />
      <span data-testid="name">{name}</span>
      <span data-testid="picked">{picked?.id ?? ""}</span>
    </div>
  );
}

describe("ServiceCombobox", () => {
  test("typing shows catalog suggestions and selecting fills the name + service", () => {
    render(<Harness />);
    const input = screen.getByRole("combobox");
    fireEvent.change(input, { target: { value: "net" } });
    const option = screen.getByText("Netflix");
    fireEvent.click(option);
    expect(screen.getByTestId("name").textContent).toBe("Netflix");
    expect(screen.getByTestId("picked").textContent).toBe("netflix");
  });

  test("free typing without selecting updates the value and shows no stale picked id", () => {
    render(<Harness />);
    const input = screen.getByRole("combobox");
    fireEvent.change(input, { target: { value: "My Custom Sub" } });
    expect(screen.getByTestId("name").textContent).toBe("My Custom Sub");
    expect(screen.getByTestId("picked").textContent).toBe("");
  });
});
