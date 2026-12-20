import { tokenize } from './lexer.js';
import { parse } from './parser/parser.js';
import { run as execute } from './execute/run.js';

export function run(source, write) {
    return execute(parse(tokenize(source)), write);
}
