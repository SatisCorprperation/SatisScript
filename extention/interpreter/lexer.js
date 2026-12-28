/**
 * @author GTREF
 * @breif This file contains the lexer.
 */
import { TokType } from "./types.js";
const keywords = new Map([
    ["let", TokType.LET],
    ["if", TokType.IF],
    ["else", TokType.ELSE],
    ["print", TokType.PRINT],
    ["const", TokType.CONST],
    ["for", TokType.FOR],
    ["true", TokType.TRUE],
    ["false", TokType.FALSE],
    ["return", TokType.RETURN],
    ["null", TokType.NULL],
    ["length", TokType.LEN],
    ["elseIf", TokType.ELSEIF],
    ["float", TokType.FLOAT],
]);
export function tokenize(source) {
    const tokens = [];
    let index = 0;
    const add = (kind, value, start = index, end = index + value.length) => {
        tokens.push({ kind, value, start, end });
    };
    const tokenizeFString = () => {
        const quote = source[index + 1];
        const start = index;
        index += 2;
        add(TokType.FSTRING_START, source.slice(start, index), start, index);
        let text = "";
        let textStart = index;
        const addText = () => {
            if (text) {
                add(TokType.STRING, text, textStart, index);
                text = "";
            }
        };
        while (index < source.length) {
            const char = source[index];
            if (char === quote) {
                addText();
                const end = index + 1;
                index++;
                add(TokType.FSTRING_END, quote, index - 1, end);
                return;
            }
            if (char === "\\") {
                text += char;
                index++;
                if (index >= source.length) {
                    break;
                }
                text += source[index];
                index++;
                continue;
            }
            if (char === "$" && source[index + 1] === "{") {
                addText();
                add(TokType.NZD, "$");
                index++;
                add(TokType.LEFT_BRACE, source[index]);
                index++;
                if (!/[A-Za-z_]/.test(source[index] ?? "")) {
                    throw new SyntaxError(`Expected a variable name in interpolation at position ${index + 1}`);
                }
                const nameStart = index++;
                while (/[A-Za-z0-9_]/.test(source[index] ?? "")) {
                    index++;
                }
                add(TokType.IDENTIFIER, source.slice(nameStart, index), nameStart, index);
                if (source[index] !== "}") {
                    throw new SyntaxError(`Expected '}' after interpolated variable at position ${index + 1}`);
                }
                add(TokType.RIGHT_BRACE, source[index]);
                index++;
                textStart = index;
                continue;
            }
            text += char;
            index++;
        }
        throw new SyntaxError(`Unterminated f-string starting at position ${start + 1}`);
    };
    while (index < source.length) {
        const char = source[index];
        if (/\s/.test(char)) {
            index++;
            continue;
        }
        if (char === "#") {
            while (index < source.length &&
                source[index] !== "\n" &&
                source[index] !== "\r") {
                index++;
            }
            continue;
        }
        if (char === "f" &&
            (source[index + 1] === '"' || source[index + 1] === "'")) {
            tokenizeFString();
            continue;
        }
        if (/[A-Za-z_]/.test(char)) {
            const start = index++;
            while (/[A-Za-z0-9_]/.test(source[index] ?? ""))
                index++;
            const value = source.slice(start, index);
            add(keywords.get(value) ?? TokType.IDENTIFIER, value, start, index);
            continue;
        }
        if (/\d/.test(char)) {
            const start = index++;
            while (/\d/.test(source[index] ?? ""))
                index++;
            if (source[index] === "." && /\d/.test(source[index + 1] ?? "")) {
                index++;
                while (/\d/.test(source[index] ?? ""))
                    index++;
            }
            add(TokType.NUMBER, source.slice(start, index), start, index);
            continue;
        }
        if (char === '"' || char === "'") {
            const quote = char;
            const start = index++;
            while (index < source.length && source[index] !== quote) {
                if (source[index] === "\\")
                    index++; // Skip an escaped character
                index++;
            }
            if (source[index] !== quote) {
                throw new SyntaxError(`Unterminated string starting at position ${start + 1}`);
            }
            index++;
            add(TokType.STRING, source.slice(start, index), start, index);
            continue;
        }
        const doubleCharacterTokens = {
            "==": TokType.EQUALS,
            "<=": TokType.LOE,
            ">=": TokType.GOE,
            "!=": TokType.NOE,
        };
        const doubleCharacter = doubleCharacterTokens[source.slice(index, index + 2)];
        if (doubleCharacter) {
            add(doubleCharacter, source.slice(index, index + 2), index, index + 2);
            index += 2;
            continue;
        }
        const singleCharacterTokens = {
            "+": TokType.ADD,
            "-": TokType.SUBTRACT,
            "*": TokType.MULTIPLY,
            "/": TokType.DIVIDE,
            "=": TokType.ASSIGN,
            "<": TokType.LESS_THAN,
            ">": TokType.GREATER_THAN,
            "{": TokType.LEFT_BRACE,
            "}": TokType.RIGHT_BRACE,
            "(": TokType.LEFT_PAREN,
            ")": TokType.RIGHT_PAREN,
            ",": TokType.COMMA,
            ";": TokType.SEMICOLON,
            $: TokType.NZD,
            "!": TokType.EXCLAIM,
        };
        const kind = singleCharacterTokens[char];
        if (kind) {
            add(kind, char);
            index++;
            continue;
        }
        throw new SyntaxError(`Unexpected character '${char}' at position ${index + 1}`);
    }
    add(TokType.EOF, "");
    return tokens;
}
