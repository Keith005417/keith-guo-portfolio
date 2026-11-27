// 创作者资料目录
// 新增人物：复制一个对象，修改 slug（URL 标识）即可。
// 未填写的图片、作品或社交媒体不会在公开页面显示。
export const creators = [
  {
    id: "iris",
    slug: "iris",
    name: "iris",
    role: "摄影师",
    location: "悉尼，澳大利亚",
    type: "photographer",
    avatar: "/assets/creators/iris/avatar.jpeg",
    heroImage: "/assets/creators/iris/hero.jpeg",
    bio: "一位行走于不同城市之间的摄影师。从上海到柬埔寨、福冈、伦敦与悉尼，以镜头记录植物、光线与日常，在不断变化的风景中寻找自己的观察视角。",
    statement: "她的镜头很少以人为中心。在悉尼，她记录植物园深处的水纹、一株蘑菇，以及铁链旁悄然盛开的白花；在福冈，她将黄昏湖面与远处的人影一同收进画面；在伦敦的 Kew Gardens，花园、湖泊与古老建筑彼此映照，构成安静的风景。即使面对城市地标，她也习惯将它们留在远处。棕榈树干之间的建筑、蓝花楹盛放时隐约显现的城市轮廓，或是暮色中逐渐沉静的天际线，都是她观察城市的方式。她习惯等待。等待花期，等待光线移动，也等待行人的身影融入风景。深绿、暗紫、湖面的金色，以及恰到好处的留白，构成了她克制而安静的视觉表达。比起抵达，她更在意途经；比起记录一座城市，她更想留住自己观看它的方式。为《审视世界》提供的原始摄影作品，延续了这种观察：从一只眼睛出发，重新思考目光与目光背后的人。",
    websiteLabel: "",
    status: "active",
    credits: [
      {
        project: "审视世界",
        role: "原始摄影",
        url: "/work.html?project=see-the-world"
      }
    ],
    // 作品图片必须确认拥有展示权或已取得相应授权。
    originalWorks: [],
    selectedWorks: [
  {
    image: "/assets/creators/iris/work-01.jpeg"
  },
  {
    image: "/assets/creators/iris/work-02.jpeg"
  },
{
    image: "/assets/creators/iris/work-03.jpeg"
  },
{
    image: "/assets/creators/iris/work-04.jpeg"
  },
{
    image: "/assets/creators/iris/work-05.jpeg"
  }
],
    social: {
      instagram: "",
      douyin: "https://v.douyin.com/OkHq3PCJquA/",
      xiaohongshu: "https://xhslink.cn/o/JYIBU8P1dU",
      behance: "",
      weibo: "",
      x: "",
      website: "",
      email: "326780303@qq.com"
    },
    legal: {
      copyright: "作品及图片的权利归属以创作者与权利人实际约定为准。",
      usage: "未经相应权利人许可，不得复制、转载、发布或用于其他用途。"
    }
  }
];

export function getCreatorById(id) {
  return creators.find(creator => creator.id === id) || null;
}

export function getCreatorBySlug(slug) {
  return creators.find(creator => creator.slug === slug) || null;
}
