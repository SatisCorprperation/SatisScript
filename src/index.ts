import { Command } from 'commander';
import { readFileSync } from 'node:fs';
import { tokenize } from './core/lexer.ts';
import { parse } from './core/parser/parser.ts';
import { run } from './core/execute/run.ts';

const program = new Command();

program
    .name('satisscript')
    .description('SS is a simple type-based language for scripting')
    .version('1.0.0');

program
    .command('run')
    .description('Executes a .ss file')
    .argument('<source>', 'Path to the .ss source file')
    .action((source) => {
        const file = readFileSync(source, 'utf8');
        run(parse(tokenize(file)));
    });

program.parse();