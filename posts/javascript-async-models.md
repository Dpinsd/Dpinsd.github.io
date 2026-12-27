---
title: "JavaScript 异步的三种心智模型"
date: 2026-09-09
category: 技术
tags: [JavaScript, 前端]
excerpt: "回调、Promise、async/await，并不只是三套语法。它们代表了对“未来才会发生的事情”的三种不同想象方式。"
cover: assets/images/cover-async.svg
---

初学 JavaScript 的时候，我一直觉得异步是一件很“玄”的事：代码明明从上往下写，执行顺序却总是不按套路出牌。

后来我才慢慢明白，理解异步的关键不是背 API，而是建立正确的心智模型：当一件事现在完成不了、未来才会有结果时，代码该如何表达它？

JavaScript 先后给出了三种答案。

## 模型一：回调——把后续动作交出去

最直接的想法是：既然结果还没出来，那就先约定好“结果出来之后要做什么”。

```js
function loadUser(id, callback) {
  setTimeout(() => {
    callback(null, { id, name: '小林' });
  }, 300);
}

loadUser(42, (error, user) => {
  if (error) {
    console.error(error);
    return;
  }
  console.log(`你好，${user.name}`);
});
```

回调模型很符合直觉：把函数当作参数传进去，等合适的时机再调用它。但它也有一个明显的代价：**控制流会被拆散。**

一旦有多个异步步骤需要依次执行，回调就会一层层嵌套；而错误处理必须在每一层重复。这就是常说的“回调地狱”。

## 模型二：Promise——把未来值装进盒子

Promise 换了一个角度：不再传递“接下来做什么”，而是先返回一个代表未来结果的对象。你可以把它想象成一个盒子，里面最终会装着一个值，或者一个错误。

```js
function loadUser(id) {
  return new Promise((resolve, reject) => {
    setTimeout(() => {
      if (!id) {
        reject(new Error('缺少用户 ID'));
        return;
      }
      resolve({ id, name: '小林' });
    }, 300);
  });
}

loadUser(42)
  .then((user) => {
    console.log(`你好，${user.name}`);
  })
  .catch(console.error);
```

Promise 让异步结果变成了可以被传递、组合和等待的值。`then` 返回一个新的 Promise，所以链式调用可以把步骤重新“拉平”；`catch` 则让错误处理有了统一的位置。

它的核心不是消灭回调，而是把回调从“手动嵌套”变成了由 Promise 管理的链。

## 模型三：async / await——用同步的写法组织异步

`async/await` 并没有取代 Promise。它只是给 Promise 加了一层更接近同步代码的语法糖。

```js
async function loadUser(id) {
  if (!id) throw new Error('缺少用户 ID');
  await new Promise((resolve) => setTimeout(resolve, 300));
  return { id, name: '小林' };
}

async function main() {
  try {
    const user = await loadUser(42);
    console.log(`你好，${user.name}`);
  } catch (error) {
    console.error(error);
  }
}

main();
```

在 `async` 函数内部，我们可以像写同步代码一样使用 `await`，异常也可以用熟悉的 `try/catch` 处理。读代码的人不需要在脑子里维护一条回调链，顺序一目了然。

但有两点值得记住：

- `await` 会暂停当前 `async` 函数的执行，但不会阻塞整个线程。
- 多个相互独立的异步任务，如果串行 `await`，会白白浪费时间；这种情况下应该用 `Promise.all` 让它们并行。

```js
const [profile, posts] = await Promise.all([loadProfile(id), loadPosts(id)]);
```

## 三者不是互相替代

下面这张表是我现在选择写法时的简单判断：

| 写法 | 适合的场景 | 需要留意的地方 |
| --- | --- | --- |
| 回调 | 一次性事件、旧接口、底层封装 | 多层嵌套和错误处理容易失控 |
| Promise | 需要组合、传递或并行多个异步任务 | 链太长时可读性会下降 |
| async/await | 有明显先后顺序的业务流程 | 独立任务不要无意中串行等待 |

实际项目里，这三种写法经常同时存在。比如一个第三方库只接受回调，我们用 `new Promise` 包一层；业务流程里再用 `async/await` 去组织。理解它们各自在表达什么，比争论“哪种更好”重要得多。

## 最后：事件循环在背后做什么

无论用哪种写法，JavaScript 依然只有一个调用栈。同步代码先执行完，才会处理任务队列里的回调；Promise 的回调会被放进微任务队列，在当前任务结束后尽快执行。

所谓“异步”，不是同时做很多件事，而是**在等待的时候，把线程让出来做别的，等结果准备好了再回来。** 想清楚这一点，`await` 后面的代码为什么会稍后执行，就不再是一个需要死记硬背的规则了。

> 语法会变，API 会变，但“如何描述未来才会发生的事”这个问题一直都在。找到适合自己的心智模型，比记住更多写法更有用。
