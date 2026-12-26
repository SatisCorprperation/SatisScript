# Pick an example, or write your own SatisScript.
const msg = "Hello, World";
let msglen = length(msg);
const enabled = true;

if (enabled) {
    print(f"${msg} is ${msglen} characters long");
    return 0;
} else if (enabled == false) {
    print("Message displaying not enabled");
    return 1;
} else {
    return 1;
}