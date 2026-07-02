const name = (arr) => {
    let index = 0;

    return function () {
        console.log(`Hello ${arr[index]}`);
        index = (index + 1) % arr.length;
    };
};

let fun = name(["Ram", "Shyam"]);

fun(); // Hello Ram
fun(); // Hello Shyam
fun(); // Hello Ram
fun(); // Hello Shyam