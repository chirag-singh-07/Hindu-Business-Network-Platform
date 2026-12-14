import test from "node:test"
import assert from "node:assert/strict"
import {
  clean,
  fieldMessage as check,
  example,
  imageMessage,
} from "../lib/field-rules.ts"

test("required and optional text, including names in multiple scripts", () => {
  for (const name of [
    "businessName",
    "content",
    "reason",
    "text",
    "copy",
    "title",
    "displayName",
    "addressLine1",
    "q",
  ]) {
    assert.ok(check(name, "   ", { required: true }))
    assert.equal(check(name, "Hello", { required: true }), "")
  }
  assert.equal(check("bio", ""), "")
  assert.ok(check("description", "  brief  ", { min: 10 }))
  assert.ok(check("text", "hello", { max: 4 }))
  assert.equal(check("firstName", "\u0905\u092e\u093f\u0924"), "")
  assert.ok(check("city", "123"))
  assert.equal(clean("businessName", "  Open Market  "), "Open Market")
})
test("international contacts and location", () => {
  assert.equal(clean("phone", "+91 (98765) 43210"), "+919876543210")
  for (const name of ["phone", "contactPhone"]) {
    assert.equal(check(name, "+91 98765-43210"), "")
    assert.ok(check(name, "+000011111"))
    assert.ok(check(name, "234abc"))
  }
  assert.equal(clean("countryCode", " in "), "IN")
  assert.ok(check("countryCode", "12"))
  assert.ok(check("postalCode", "012345", { country: "in" }))
  assert.ok(check("postalCode", "12345", { country: "IN" }))
  assert.equal(check("postalCode", "400001", { country: "IN" }), "")
  assert.equal(check("postalCode", "SW1A 1AA", { country: "GB" }), "")
})
test("auth fields and password preservation", () => {
  for (const name of ["email", "contactEmail"]) {
    assert.ok(check(name, "a@b"))
    assert.ok(check(name, "a..b@example.com"))
    assert.equal(check(name, "contact+member@example.com"), "")
  }
  assert.equal(check("code", "012345"), "")
  assert.ok(check("code", "12345"))
  assert.ok(check("termsAccepted", ""))
  assert.equal(clean("currentPassword", " keep spaces "), " keep spaces ")
  assert.ok(check("newPassword", "short", { min: 12 }))
  assert.ok(check("confirm", "different", { password: "original" }))
  assert.equal(
    check("confirmNewPassword", "matching", { password: "matching" }),
    ""
  )
})
test("ratings and ad links", () => {
  for (const n of ["6", "0", "1.5"]) assert.ok(check("rating", n))
  assert.equal(check("rating", "5"), "")
  for (const url of [
    "http://example.com",
    "https://user@example.com",
    "https://bad url",
    "invalid",
  ])
    assert.ok(check("url", url))
  assert.equal(check("url", "https://example.com/offers"), "")
})
test("image limits and editor examples", () => {
  assert.ok(imageMessage({ type: "image/jpeg", size: 0 }))
  assert.ok(imageMessage({ type: "image/gif", size: 123 }))
  assert.ok(imageMessage({ type: "image/png", size: 5242881 }))
  assert.equal(imageMessage({ type: "image/webp", size: 5242880 }), "")
  assert.notEqual(example("text", "Message"), example("text", "Your review"))
  assert.notEqual(
    example("content", "Edit post"),
    example("content", "Add a comment")
  )
})
