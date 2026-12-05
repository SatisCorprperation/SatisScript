import { TokType } from './types.ts';
import type { Token } from './types.ts';

const keywords = new Map<string, TokType>([
    ['let', TokType.LET],
    ['if', TokType.IF],
    ['else', TokType.ELSE],
    ['print', TokType.PRINT],
]);

export function tokenize(source: string) {
    const tokens: Token[] = [];
    let index = 0;

    const add = (kind: TokType, value: string) => {
        tokens.push({ kind, value });
    };

    while (index < source.length) {
        const char = source[index]!;

        if (/\s/.test(char)) {
            index++;
            continue;
        }

        if (/[A-Za-z_]/.test(char)) {
            const start = index++;
            while (/[A-Za-z0-9_]/.test(source[index] ?? '')) index++;
            const value = source.slice(start, index);
            add(keywords.get(value) ?? TokType.IDENTIFIER, value);
            continue;
        }

        if (/\d/.test(char)) {
            const start = index++;
            while (/\d/.test(source[index] ?? '')) index++;

            if (source[index] === '.' && /\d/.test(source[index + 1] ?? '')) {
                index++;
                while (/\d/.test(source[index] ?? '')) index++;
            }

            add(TokType.NUMBER, source.slice(start, index));
            continue;
        }

        if (char === '"' || char === "'") {
            const quote = char;
            const start = index++;

            while (index < source.length && source[index] !== quote) {
                if (source[index] === '\\') index++; // Skip an escaped character
                index++;
            }

            if (source[index] !== quote) {
                throw new Error(`Unterminated string starting at position ${start + 1}`);
            }

            index++;
            add(TokType.STRING, source.slice(start, index));
            continue;
        }

        if (char === '=' && source[index + 1] === '=') {
            add(TokType.EQUALS, '==');
            index += 2;
            continue;
        }

        const singleCharacterTokens: Partial<Record<string, TokType>> = {
            '+': TokType.ADD,
            '-': TokType.SUBTRACT,
            '*': TokType.MULTIPLY,
            '/': TokType.DIVIDE,
            '=': TokType.ASSIGN,
            '<': TokType.LESS_THAN,
            '>': TokType.GREATER_THAN,
            '{': TokType.LEFT_BRACE,
            '}': TokType.RIGHT_BRACE,
            '(': TokType.LEFT_PAREN,
            ')': TokType.RIGHT_PAREN,
            ',': TokType.COMMA,
            ';': TokType.SEMICOLON,
        };

        const kind = singleCharacterTokens[char];
        if (kind) {
            add(kind, char);
            index++;
            continue;
        }

        throw new Error(`Unexpected character '${char}' at position ${index + 1}`);
    }

    add(TokType.EOF, '');
    return tokens;
}
