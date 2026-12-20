import { describe, expect, it } from "vitest";
import { buildRoundMessage, initialAnswers, MAX_MESSAGE_CHARS, specProgress } from "./model";

const questions = [
  { id: "data", text: "What data is in an order?", defaultAnswer: "Customer, product, status" },
  { id: "auth", text: "How is access secured?", defaultAnswer: "Basic authentication" },
];

describe("initialAnswers", () => {
  it("starts each answer at the model's default", () => {
    expect(initialAnswers(questions)).toEqual({
      data: "Customer, product, status",
      auth: "Basic authentication",
    });
  });
});

describe("buildRoundMessage", () => {
  it("pairs each question with its answer and appends brainstorming", () => {
    const result = buildRoundMessage(questions, { data: "Customer, product", auth: "OAuth" }, "Add refunds");
    expect(result).toEqual({
      message:
        "What data is in an order?\nAnswer: Customer, product\n\nHow is access secured?\nAnswer: OAuth\n\nAdditional ideas: Add refunds",
    });
  });

  it("skips blank answers", () => {
    const result = buildRoundMessage(questions, { data: "   ", auth: "OAuth" }, "");
    expect(result).toEqual({ message: "How is access secured?\nAnswer: OAuth" });
  });

  it("refuses an empty round", () => {
    expect(buildRoundMessage(questions, { data: "", auth: "" }, "  ")).toEqual({
      error: "Write an answer or an idea first.",
    });
  });

  it("refuses a message the API would reject", () => {
    const long = "x".repeat(MAX_MESSAGE_CHARS + 1);
    const result = buildRoundMessage([], {}, long);
    expect("error" in result).toBe(true);
  });
});

describe("specProgress", () => {
  it("counts filled sections", () => {
    expect(specProgress({ name: "Orders", users: ["Staff"], goals: ["Track orders"] })).toEqual({
      filled: 3,
      total: 6,
    });
  });
});
