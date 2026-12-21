export var TokType;
(function (TokType) {
    TokType["EOF"] = "TOK_EOF";
    TokType["IDENTIFIER"] = "TOK_IDENTIFIER";
    TokType["NUMBER"] = "TOK_NUMBER";
    TokType["STRING"] = "TOK_STRING";
    TokType["FSTRING_START"] = "TOK_FSTRING_START";
    TokType["FSTRING_END"] = "TOK_FSTRING_END";
    // Keywords
    TokType["LET"] = "TOK_LET";
    TokType["CONST"] = "TOK_CONST";
    TokType["IF"] = "TOK_IF";
    TokType["ELSE"] = "TOK_ELSE";
    TokType["PRINT"] = "TOK_PRINT";
    TokType["FOR"] = "TOK_FOR";
    TokType["TRUE"] = "TOK_TRUE";
    TokType["FALSE"] = "TOK_FALSE";
    TokType["RETURN"] = "TOK_RETURN";
    TokType["LEN"] = "TOK_LEN";
    TokType["ELSEIF"] = "TOK_ELSEIF";
    // Operators
    TokType["ADD"] = "TOK_ADD";
    TokType["SUBTRACT"] = "TOK_SUBTRACT";
    TokType["MULTIPLY"] = "TOK_MULTIPLY";
    TokType["DIVIDE"] = "TOK_DIVIDE";
    TokType["ASSIGN"] = "TOK_ASSIGN";
    TokType["EQUALS"] = "TOK_EQUALS";
    TokType["LESS_THAN"] = "TOK_LESS_THAN";
    TokType["GREATER_THAN"] = "TOK_GREATER_THAN";
    // Punctuation
    TokType["LEFT_BRACE"] = "TOK_LEFT_BRACE";
    TokType["RIGHT_BRACE"] = "TOK_RIGHT_BRACE";
    TokType["LEFT_PAREN"] = "TOK_LEFT_PAREN";
    TokType["RIGHT_PAREN"] = "TOK_RIGHT_PAREN";
    TokType["COMMA"] = "TOK_COMMA";
    TokType["SEMICOLON"] = "TOK_SEMICOLON";
    TokType["NZD"] = "TOK_NZD";
    TokType["NULL"] = "TOK_NULL";
})(TokType || (TokType = {}));
