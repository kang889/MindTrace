#include <cassert>
#include <iostream>
#include <vector>

int main() {
    int total = 0;
    std::vector<int> trace;
    for (int i = 2; i <= 8; i += 2) { trace.push_back(i); total += i; }
    assert((trace == std::vector<int>{2, 4, 6, 8}) && total == 20);

    total = 0;
    trace.clear();
    for (int i = 5; i >= 1; i -= 2) { trace.push_back(i); total += i; }
    assert((trace == std::vector<int>{5, 3, 1}) && total == 9);

    total = 0;
    int i = 4;
    while (i < 4) { total += i; i++; }
    assert(i == 4 && total == 0);

    i = 1;
    while (i <= 3) { total += i; i++; }
    assert(i == 4 && total == 6);

    total = 0;
    i = 4;
    do { total += i; i++; } while (i < 4);
    assert(i == 5 && total == 4);

    total = 0;
    i = 1;
    do { total += i; i++; } while (i <= 3);
    assert(i == 4 && total == 6);
    std::cout << "Six trusted C++ trial traces passed.\n";
}
