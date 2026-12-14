#include <cassert>
#include <iostream>

void by_value(int x) { x = 9; assert(x == 9); }
void by_reference(int& x) { x = 9; }

int main() {
    int a[] = {4, 7, 2, 9};
    assert(a[1] == 7 && a[3] == 9);
    int sum = 0;
    const int values[] = {4, 7, 2};
    const int totals[] = {4, 11, 13};
    for (int i = 0; i < 3; ++i) {
        sum += values[i];
        assert(sum == totals[i]);
    }
    int b[] = {4, 7, 2};
    b[1] = 5;
    assert(b[0] == 4 && b[1] == 5 && b[2] == 2);
    const int temp = b[0];
    b[0] = b[2];
    assert(b[0] == 2 && b[1] == 5 && b[2] == 2 && temp == 4);
    b[2] = temp;
    assert(b[0] == 2 && b[1] == 5 && b[2] == 4);
    int step = 4;
    int down = 0;
    for (; step > 0; step = step - 1) down += step;
    assert(step == 0 && down == 10);
    int first = 3, second = 7;
    int* p = &first;
    *p = 5;
    assert(first == 5 && second == 7 && p == &first && *p == 5);
    p = &second;
    assert(first == 5 && second == 7 && p == &second);
    *p = 9;
    assert(first == 5 && second == 9 && p == &second);
    first = 2; second = 8; p = &second; *p = 4;
    assert(first == 2 && second == 4 && p == &second && *p == 4);
    first = 4; second = 9; p = &first;
    int* q = p;
    *q = 6;
    assert(first == 6 && second == 9 && q == &first && p == q && *p == 6);
    first = 4; p = &second; *q += 2;
    assert(first == 6 && second == 9 && p == &second && q == &first && *p == 9);
    first = 3; second = 7;
    int& r = first;
    r = second;
    assert(&r == &first && first == 7 && second == 7);
    by_value(first);
    assert(first == 7);
    by_reference(first);
    assert(first == 9 && second == 7 && &r == &first);
    int count = 0;
    for (int row = 0; row < 2; ++row) {
        for (int col = 0; col < 3; ++col) {
            assert(count == 3 * row + col);
            ++count;
        }
    }
    assert(count == 6);
    int zero = 0;
    for (int row = 0; row < 2; ++row)
        for (int col = 0; col < 0; ++col) ++zero;
    assert(zero == 0);
    sum = 0;
    for (int i = 0; i < 5; ++i) { if (i == 2) continue; sum += i; }
    assert(sum == 8);
    sum = 0;
    int counter = 0;
    for (; counter < 5; ++counter) { if (counter == 2) break; sum += counter; }
    assert(counter == 2 && sum == 1);
    std::cout << "Array, memory, descending, nested and control C++ traces passed.\n";
}
